class_name Bag
## Slots of stacked items (inventory.ts): the backpack and the trunk.
## id: name, how many to a slot, icon, what it is for
const ITEMS := {can = ["Su Bidonu", 1, "bidon", "5 litre içme suyu alır. Çeşmeden ya da kaynatılmış suyla dolar."], cookedFish = ["Pişmiş Balık", 4, "eat", "Doyurur."], smokedFish = ["Tütsülenmiş Balık", 8, "smoked", "Bozulmaz, doyurur. Markette çiğ balıktan iyi para eder."], canvas = ["Çadır Bezi", 1, "canvas", "Kendi kampının çadırı ve tentesi için."], nails = ["Çivi Kutusu", 6, "nails", "Odunluk, masa, teras: kampta ne çakılacaksa."],
	binoculars = ["Dürbün", 1, "binoculars", "Uzağı sekiz kat yaklaştırır. Baktığın hayvan deftere yazılır."], camera = ["Fotoğraf Makinesi", 1, "photo", "Çektiğin kare albümde kalır: yer, gün, saat."], mushroom = ["Mantar", 12, "mushroom", "Üç tanesi tavada bir tabak sote olur."],
	fruit = ["Elma", 6, "food", "Biraz doyurur, biraz da susuzluğu alır."], flashlight = ["El Feneri", 1, "torch", "Karanlıkta önünü aydınlatır."],
	matches = ["Kibrit", 1, "match", "Ateşi yakmak için."], brush = ["Çalı Çırpı", 8, "twig", "Ateşi tutuşturur, çabuk yanar."], wood = ["Odun", 6, "wood", "Uzun yanar. Odunluğa dizilir, evde kullanılır."], metal = ["Metal Boru", 6, "pipe", "Barınak direği, ev iskeleti."],
	tarp = ["Branda", 1, "tarp", "Dört direğin arasına gerilince barınak olur."], pot = ["Tencere", 1, "pot", "Göl suyunu ateşte kaynatmak için."], axe = ["Balta", 1, "axe", "Ağaç keser, kütük kırar."], saw = ["Motorlu Testere", 1, "saw", "Baltadan hızlı keser. Devri yeşilde tut, bastırıp boğma."], mix = ["Testere Yakıtı", 4, "mix", "Benzin ve yağ karışımı. Testerenin deposu bitince kendiliğinden konur."], rod = ["Olta", 1, "rod", "Su kenarında kullanılır."], fish = ["Çiğ Balık", 4, "fish", "Ateşte pişir ya da markette sat."],
	chair = ["Sandalye", 1, "chair", "Bagajdan ele alınır, bakılan yere kurulur."], lantern = ["Gaz Lambası", 1, "lantern", "Elde taşınır, masaya konur."],
	table = ["Katlanır Masa", 1, "table", "Üstüne lamba ve ocak konur."], stove = ["Kamp Ocağı", 1, "stove", "Ateş yakmadan su kaynatır, balık pişirir."], chest = ["Kamp Sandığı", 1, "chest", "Kampta kalır, eşya saklar."], rug = ["Kilim", 1, "rug", "Yere serilir, üstünde oturulur."], hammock = ["Hamak", 1, "hammock", "Sehpasıyla kurulur, içinde uzanılır."], keg = ["Su Deposu", 1, "keg", "Yirmi litre içme suyu. Su tankından dolar; kampta ondan içilir, bidon ondan dolar."], cooler = ["Buzluk", 1, "cooler", "Mutfak kutusunu kampa taşır: araç uzakta kalsa da pişirirsin."], battery = ["Yedek Pil", 6, "battery", "Fener bitince takılır."],
	cezve = ["Cezve", 1, "cezve", "Ocakta bir fincan Türk kahvesi pişirir."], moka = ["Moka", 1, "moka", "İki fincan sert kahve çıkarır."], dripper = ["Filtre", 1, "dripper", "İki fincan filtre kahve süzer."], teapot = ["Demlik", 1, "teapot", "Dört bardak çay demler."],
	pan = ["Tava", 1, "pan", "Kahvaltıyı ocakta ya da ateşte pişirir."], grate = ["Izgara Teli", 1, "grate", "Kamp ateşinin üstüne konur."], thermos = ["Termos", 1, "flask", "Üç fincan sıcak içeceği yola taşır."],
	coffee = ["Kahve", 8, "bean", "Bir demlik kahve çıkar."], tea = ["Çay", 8, "leaf", "Bir demlik çay çıkar."], breakfast = ["Kahvaltılık", 4, "egg", "Yumurta, ekmek, peynir: tavada bir tabak."], meat = ["Et", 4, "meat", "Izgaraya ya da güvece."], veg = ["Sebze", 6, "veg", "Çorbaya, güvece, ızgaranın yanına."], tin = ["Konserve", 6, "tin", "Soğuk da yenir, ısıtınca daha iyi."]}
var slots := []
func _init(n: int) -> void: slots.resize(n)
func clear() -> void: slots.fill(null)
func count(id: String) -> int:
	var n := 0
	for s in slots: if s and s[0] == id: n += s[1]
	return n
func room(id: String) -> int:
	var n := 0
	for s in slots: n += ITEMS[id][1] if not s else ITEMS[id][1] - s[1] if s[0] == id else 0
	return n
func add(id: String, n := 1) -> int:
	var left := n
	for pass_ in 2: for i in slots.size():
		if left <= 0: return n
		if pass_ == 0 and slots[i] and slots[i][0] == id: var k := mini(left, ITEMS[id][1] - slots[i][1]); slots[i][1] += k; left -= k
		elif pass_ == 1 and not slots[i]: var k := mini(left, ITEMS[id][1]); slots[i] = [id, k]; left -= k
	return n - left
func remove(id: String, n := 1) -> int:
	var left := n
	for i in range(slots.size() - 1, -1, -1):
		if left <= 0: break
		if not slots[i] or slots[i][0] != id: continue
		var k := mini(left, slots[i][1]); slots[i][1] -= k; left -= k
		if slots[i][1] <= 0: slots[i] = null
	return n - left
func move(i: int, to: Bag) -> int:
	if not slots[i]: return 0
	var id: String = slots[i][0]; var n := to.add(id, slots[i][1]); slots[i][1] -= n
	if slots[i][1] <= 0: slots[i] = null
	return n
func save() -> Array: return slots.map(func(s: Variant) -> Array: return s.duplicate() if s else [])
func restore(d: Variant) -> void:
	if not d is Array: return
	clear()
	for s in d.slice(0, slots.size()): if s is Array and s.size() == 2 and ITEMS.has(s[0]) and Things.number(s[1]) and s[1] > 0: add(s[0], mini(int(s[1]), ITEMS[s[0]][1]))
