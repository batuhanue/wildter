"""Packs the baked resources tighter, without touching what is in them.

Godot writes a compressed .res in blocks of 4 KB at a quick setting. The reader takes the size of the block from the
file itself, so the same bytes can stand in larger blocks at the slowest setting: a smaller package, nothing else.
    python3 tools/godot/pack.py            (needs: pip install zstandard; run after a bake, before apk.sh)
"""
import glob, os, struct, sys
import zstandard

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'world')
BLOCK, LEVEL, ZSTD = 1 << 18, 19, 2


def read(b):
    """The plain bytes of a compressed resource, and the size of its blocks; None for any other file."""
    if b[:4] != b'RSCC':
        return None
    mode, size, total = struct.unpack_from('<III', b, 4)
    if mode != ZSTD:
        return None
    n = total // size + 1
    lengths = struct.unpack_from('<%dI' % n, b, 16)
    at, out, d = 16 + 4 * n, [], zstandard.ZstdDecompressor()
    for i, l in enumerate(lengths):
        want = size if i < n - 1 else total % size
        out.append(d.decompress(b[at:at + l], max_output_size=max(want, 1)) if want else b'')
        at += l
    plain = b''.join(out)
    assert len(plain) == total, (len(plain), total)
    return plain, size


def write(plain):
    c, total = zstandard.ZstdCompressor(level=LEVEL, write_checksum=False), len(plain)
    blocks = [c.compress(plain[i * BLOCK:(i + 1) * BLOCK]) for i in range(total // BLOCK + 1)]
    return b''.join([b'RSCC', struct.pack('<III', ZSTD, BLOCK, total), struct.pack('<%dI' % len(blocks), *map(len, blocks)), *blocks, b'RSCC'])


def main():
    before = after = 0
    for f in sorted(glob.glob(os.path.join(ROOT, '**', '*.res'), recursive=True)):
        with open(f, 'rb') as h:
            b = h.read()
        got = read(b)
        before += len(b)
        if got and got[1] != BLOCK:
            new = write(got[0])
            assert read(new)[0] == got[0], f
            if len(new) < len(b):
                with open(f + '.new', 'wb') as h:
                    h.write(new)
                os.replace(f + '.new', f)
                b = new
        after += len(b)
    print('%.1f MB -> %.1f MB' % (before / 1048576, after / 1048576))


if __name__ == '__main__':
    sys.exit(main())
