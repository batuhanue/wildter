// Offline renderer for Wildter vehicle audio.
// Built against the MIT-licensed Engine Simulator core (AngeTheGreat) through the
// engine-sim-sound-exporter fork (Talhasarac). Clip capture follows that fork's
// audio_export_main.cpp; this version fixes the synthesizer gain instead of using
// the automatic leveler so idle, part load and full load keep their real loudness.
#include "engine.h"
#include "simulator.h"
#include "units.h"
#include "compiler.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {
constexpr int Rate = 44100;
constexpr double Frame = 0.01;

struct Options {
    std::string script, mode = "loop", out;
    double rpm = 1000, throttle = 0, seconds = 2, warmup = 3, gain = 1, holdNm = 40, flare = 1300, dry = 0;
    std::string timeline, traceOut;
};

// One continuous take driven by keyframes: "t throttle ignition starter holdRpm holdNm".
// Throttle and the dynamometer speed glide linearly between keys; ignition, starter and
// the dyno on/off switch step. holdRpm 0 leaves the engine free (neutral).
struct Key { double t, throttle, ign, starter, hold, nm; };
std::vector<Key> readTimeline(const std::string &path) {
    std::ifstream f(path);
    if (!f) throw std::runtime_error("cannot read " + path);
    std::vector<Key> keys;
    std::string line;
    while (std::getline(f, line)) {
        if (line.empty() || line[0] == '#') continue;
        Key k{};
        if (std::sscanf(line.c_str(), "%lf %lf %lf %lf %lf %lf", &k.t, &k.throttle, &k.ign, &k.starter, &k.hold, &k.nm) == 6) keys.push_back(k);
    }
    if (keys.size() < 2) throw std::runtime_error("timeline needs two keys");
    return keys;
}

struct Sim {
    Engine *engine = nullptr;
    Vehicle *vehicle = nullptr;
    Transmission *transmission = nullptr;
    Simulator *simulator = nullptr;
};

struct Stats {
    double sum = 0, sq = 0, min = 1e9, max = 0;
    int n = 0;
    void add(double v) { sum += v; sq += v * v; min = std::min(min, v); max = std::max(max, v); n++; }
    double mean() const { return n ? sum / n : 0; }
    double sd() const { return n ? std::sqrt(std::max(0.0, sq / n - mean() * mean())) : 0; }
};

void u16(std::ofstream &f, std::uint16_t v) { f.put(char(v & 255)); f.put(char(v >> 8)); }
void u32(std::ofstream &f, std::uint32_t v) { for (int i = 0; i < 4; i++) f.put(char((v >> (8 * i)) & 255)); }

void writeWav(const std::string &path, const std::vector<int16_t> &s) {
    std::ofstream f(path, std::ios::binary);
    if (!f) throw std::runtime_error("cannot write " + path);
    const std::uint32_t bytes = std::uint32_t(s.size() * 2);
    f.write("RIFF", 4); u32(f, 36 + bytes); f.write("WAVE", 4);
    f.write("fmt ", 4); u32(f, 16); u16(f, 1); u16(f, 1); u32(f, Rate); u32(f, Rate * 2); u16(f, 2); u16(f, 16);
    f.write("data", 4); u32(f, bytes);
    f.write(reinterpret_cast<const char *>(s.data()), bytes);
}

std::vector<int16_t> readPcm(const std::string &path) {
    std::ifstream f(path, std::ios::binary);
    std::vector<char> d((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
    if (d.size() < 44 || std::string(d.data(), 4) != "RIFF") throw std::runtime_error("bad impulse " + path);
    size_t p = 12;
    std::vector<int16_t> out;
    while (p + 8 <= d.size()) {
        const std::string id(d.data() + p, 4);
        std::uint32_t n = 0;
        for (int i = 0; i < 4; i++) n |= std::uint32_t(std::uint8_t(d[p + 4 + i])) << (8 * i);
        if (id == "data") {
            out.resize(n / 2);
            std::copy(d.begin() + p + 8, d.begin() + p + 8 + (n & ~1u), reinterpret_cast<char *>(out.data()));
            return out;
        }
        p += 8 + n + (n & 1);
    }
    throw std::runtime_error("no data " + path);
}

Sim load(const Options &o) {
    Sim s;
    es_script::Compiler compiler;
    compiler.initialize();
    *es_script::Compiler::output() = es_script::Compiler::Output();
    if (!compiler.compile(o.script.c_str())) { compiler.destroy(); throw std::runtime_error("compile failed, see error_log.log"); }
    const auto output = compiler.execute();
    compiler.destroy();
    s.engine = output.engine; s.vehicle = output.vehicle; s.transmission = output.transmission;
    if (!s.engine || !s.vehicle || !s.transmission) throw std::runtime_error("script must set engine, vehicle and transmission");
    s.simulator = s.engine->createSimulator(s.vehicle, s.transmission);
    s.engine->calculateDisplacement();
    s.simulator->setSimulationFrequency(int(s.engine->getSimulationFrequency()));
    auto a = s.simulator->synthesizer().getAudioParameters();
    a.inputSampleNoise = float(s.engine->getInitialJitter());
    a.airNoise = float(s.engine->getInitialNoise());
    a.dF_F_mix = float(s.engine->getInitialHighFrequencyGain());
    // The bare pressure in the pipes: no noise, no jitter, no recorded room (tools/godot/sounds/engine.py makes the rest).
    if (o.dry > 0) { a.inputSampleNoise = 0; a.airNoise = 0; a.dF_F_mix = 0; a.convolution = 0; }
    // Fixed output gain: the stock leveler would push every clip to the same peak.
    a.volume = 1.0f;
    a.levelerMinGain = a.levelerMaxGain = float(o.gain);
    s.simulator->synthesizer().setAudioParameters(a);
    // initialize() already copied the defaults into the filter; pin it to one gain.
    s.simulator->synthesizer().m_levelingFilter.p_minLevel = float(o.gain);
    s.simulator->synthesizer().m_levelingFilter.p_maxLevel = float(o.gain);
    for (int i = 0; i < s.engine->getExhaustSystemCount(); i++) {
        ImpulseResponse *r = s.engine->getExhaustSystem(i)->getImpulseResponse();
        if (!r) continue;
        const auto w = readPcm(r->getFilename());
        s.simulator->synthesizer().initializeImpulseResponse(w.data(), unsigned(w.size()), float(r->getVolume()), i);
    }
    return s;
}

// holdRpm > 0 engages the dynamometer. holdNm limits its torque, which turns it into
// a soft idle governor instead of a rigid speed lock.
void state(Sim &s, double throttle, bool ignition, bool starter, double holdRpm, double holdNm = 0) {
    s.engine->setSpeedControl(std::clamp(throttle, 0.0, 1.0));
    s.engine->getIgnitionModule()->m_enabled = ignition;
    s.simulator->m_starterMotor.m_enabled = starter;
    s.simulator->m_dyno.m_enabled = s.simulator->m_dyno.m_hold = holdRpm > 0;
    s.simulator->m_dyno.m_maxTorque = units::torque(holdNm > 0 ? holdNm : 13558.0, units::Nm);
    if (holdRpm > 0) s.simulator->m_dyno.m_rotationSpeed = units::rpm(holdRpm);
}

void drain(Simulator *sim, std::vector<int16_t> *to, int limit) {
    int16_t buf[4096];
    while (sim->synthesizer().m_audioBuffer.size() > 0 && limit != 0) {
        int n = std::min<int>(int(sim->synthesizer().m_audioBuffer.size()), 4096);
        if (limit > 0) n = std::min(n, limit);
        const int read = sim->readAudioOutput(n, buf);
        if (read <= 0) break;
        if (to) to->insert(to->end(), buf, buf + read);
        if (limit > 0) limit -= read;
    }
}

// Runs the simulation for `seconds`; records exactly `samples` when `to` is set.
std::vector<int> trace;

void run(Sim &s, double seconds, std::vector<int16_t> *to = nullptr, Stats *rpm = nullptr, Stats *torque = nullptr) {
    const size_t target = to ? to->size() + size_t(std::lround(seconds * Rate)) : 0;
    double t = 0;
    while (t < seconds || (to && to->size() < target)) {
        const double dt = t < seconds ? std::min(Frame, seconds - t) : Frame;
        s.simulator->startFrame(dt);
        while (s.simulator->simulateStep()) {}
        s.simulator->endFrame();
        while (s.simulator->synthesizer().renderAudioNonblocking()) {}
        if (rpm) rpm->add(std::abs(s.engine->getRpm()));
        if (to && rpm) trace.push_back(int(std::lround(std::abs(s.engine->getRpm()))));
        if (torque) torque->add(units::convert(s.simulator->getFilteredDynoTorque(), units::Nm));
        drain(s.simulator, to, to ? int(target - to->size()) : -1);
        t += dt;
    }
}

Options parse(int argc, char **argv) {
    Options o;
    for (int i = 1; i < argc; i++) {
        const std::string k = argv[i];
        if (i + 1 >= argc) throw std::runtime_error("missing value for " + k);
        const std::string v = argv[++i];
        if (k == "--script") o.script = v;
        else if (k == "--mode") o.mode = v;
        else if (k == "--out") o.out = v;
        else if (k == "--rpm") o.rpm = std::stod(v);
        else if (k == "--throttle") o.throttle = std::stod(v);
        else if (k == "--seconds") o.seconds = std::stod(v);
        else if (k == "--warmup") o.warmup = std::stod(v);
        else if (k == "--gain") o.gain = std::stod(v);
        else if (k == "--hold-nm") o.holdNm = std::stod(v);
        else if (k == "--dry") o.dry = std::stod(v);
        else if (k == "--flare") o.flare = std::stod(v);
        else if (k == "--timeline") o.timeline = v;
        else if (k == "--trace") o.traceOut = v;
        else throw std::runtime_error("unknown option " + k);
    }
    if (o.script.empty() || o.out.empty()) throw std::runtime_error("--script and --out are required");
    return o;
}
} // namespace

int main(int argc, char **argv) {
    try {
        const Options o = parse(argc, argv);
        Sim s = load(o);
        std::vector<int16_t> pcm;
        Stats rpm, idle, torque;
        if (o.mode == "loop") {
            // Spin up on the starter, then let the dynamometer hold the target speed.
            state(s, .2, true, true, 0);
            run(s, 1.2);
            state(s, o.throttle, true, false, o.rpm);
            run(s, o.warmup);
            run(s, o.seconds, &pcm, &rpm, &torque);
        }
        else if (o.mode == "starter") {
            // Key turned, fuel cut: only the starter turns the engine.
            state(s, 0, false, true, 0);
            run(s, o.seconds, &pcm, &rpm);
        }
        else if (o.mode == "start") {
            // Matches the game's 0.85 s cranking phase. The ignition catches, the engine
            // flares to --flare rpm and the soft governor settles it at --rpm.
            state(s, 0, false, true, 0);
            run(s, .85);
            state(s, o.throttle, true, true, 0);
            run(s, .3, &pcm, &rpm);
            state(s, o.throttle, true, false, 0);
            double t = .3;
            while (t < 1.2 && std::abs(s.engine->getRpm()) < o.flare) { run(s, Frame, &pcm, &rpm); t += Frame; }
            state(s, 0, true, false, o.rpm, o.holdNm);
            run(s, std::max(0.0, o.seconds - t), &pcm, &rpm);
        }
        else if (o.mode == "failed") {
            state(s, 0, false, true, 0);
            run(s, .85);
            run(s, o.seconds * .65, &pcm, &rpm);
            state(s, 0, false, false, 0);
            run(s, o.seconds * .35, &pcm, &rpm);
        }
        else if (o.mode == "shutdown" || o.mode == "idle") {
            state(s, .1, true, true, 0);
            run(s, 1.2);
            state(s, 0, true, false, o.rpm, o.holdNm);
            run(s, o.warmup, nullptr, &idle);
            if (o.mode == "shutdown") state(s, 0, false, false, 0);
            run(s, o.seconds, &pcm, &rpm);
        }
        else if (o.mode == "timeline") {
            const auto keys = readTimeline(o.timeline);
            std::vector<double> rpmTrace, loadTrace;
            const double end = keys.back().t;
            double t = 0;
            size_t i = 0;
            while (t < end) {
                while (i + 2 < keys.size() && t >= keys[i + 1].t) i++;
                const Key &a = keys[i], &b = keys[i + 1];
                const double x = std::clamp((t - a.t) / std::max(1e-6, b.t - a.t), 0.0, 1.0);
                const double hold = a.hold > 0 && b.hold > 0 ? a.hold + (b.hold - a.hold) * x : a.hold;
                state(s, a.throttle + (b.throttle - a.throttle) * x, a.ign > .5, a.starter > .5, hold, a.nm);
                run(s, Frame, &pcm);
                rpmTrace.push_back(std::abs(s.engine->getRpm()));
                loadTrace.push_back(a.throttle + (b.throttle - a.throttle) * x);
                t += Frame;
            }
            if (!o.traceOut.empty()) {
                std::ofstream tf(o.traceOut);
                tf << "{\"frame\":" << Frame << ",\"rpm\":[";
                for (size_t j = 0; j < rpmTrace.size(); j++) tf << (j ? "," : "") << std::lround(rpmTrace[j]);
                tf << "],\"throttle\":[";
                for (size_t j = 0; j < loadTrace.size(); j++) tf << (j ? "," : "") << std::round(loadTrace[j] * 1000) / 1000;
                tf << "]}";
            }
        }
        else throw std::runtime_error("unknown mode " + o.mode);
        int peak = 0, clipped = 0;
        for (int16_t x : pcm) {
            peak = std::max(peak, std::abs(int(x)));
            if (x >= 32767 || x <= -32768) clipped++;
        }
        writeWav(o.out, pcm);
        std::cout << "{\"mode\":\"" << o.mode << "\",\"samples\":" << pcm.size()
                  << ",\"rpm\":" << rpm.mean() << ",\"rpm_sd\":" << rpm.sd()
                  << ",\"rpm_min\":" << rpm.min << ",\"rpm_max\":" << rpm.max
                  << ",\"warm_rpm\":" << idle.mean() << ",\"dyno_nm\":" << torque.mean()
                  << ",\"peak\":" << peak << ",\"clipped\":" << clipped << ",\"trace\":[";
        for (size_t i = 0; i < trace.size(); i += 5) std::cout << (i ? "," : "") << trace[i];
        std::cout << "]}" << std::endl;
        s.simulator->endAudioRenderingThread();
        return 0;
    }
    catch (const std::exception &e) {
        std::cerr << "export failed: " << e.what() << '\n';
        return 1;
    }
}
