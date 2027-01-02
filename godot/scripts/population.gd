extends RefCounted
## Save keys are permanent. The first two residents have story-driven routes.
const PEOPLE := [
	{key="cem",name="Cem Usta",role="Kereste ustası",home="Çamlıgöl",coat="828994",cap="df9944"},
	{key="murat",name="Murat",role="Kereste sürücüsü",home="Nehirköy",coat="aeb6bb",cap="358d90"},
	{key="salih",name="Salih",role="Bakkal",home="Çamlıgöl",coat="5e896c",cap="d8bd88",
		work="shop",start=7,end=21},
	{key="orhan",name="Orhan",role="Tamirci",home="Çamlıgöl",coat="49688b",cap="aa5038",
		work="garage",start=8,end=19},
	{key="vedat",name="Vedat",role="Su tesisatçısı",home="Nehirköy",coat="638994",cap="cc9240",
		work="water",start=6,end=16},
	{key="halil",name="Halil",role="Marangoz",home="Nehirköy",coat="a7744b",cap="634b3c",
		work="joinery",start=8,end=18},
	{key="yusuf",name="Yusuf",role="Kamp aşçısı",home="Karadere",coat="e4d6b9",cap="fff3df",
		work="kitchen",start=5,end=20},
	{key="bekir",name="Bekir",role="Orman işçisi",home="Karadere",coat="537253",cap="e58929",
		work="forest",start=6,end=17},
	{key="ibrahim",name="İbrahim",role="Sütçü",home="Akdağ",coat="829aab",cap="eece97",
		work="dairy",start=5,end=14},
	{key="osman",name="Osman",role="Meyve yetiştiricisi",home="Akdağ",coat="9e624c",cap="c9ad69",
		work="orchard",start=7,end=18},
	{key="ali",name="Ali",role="Balıkçı",home="Gölhisar",coat="467e86",cap="be6338",
		work="catch",start=5,end=17},
	{key="kemal",name="Kemal",role="Feribot kaptanı",home="Gölbaşı",coat="415573",cap="e2e3dc",
		work="pier",start=6,end=22}
]

## The two who were neighbours among the five hundred until Adım 3 and have a name, a post and a trouble of their own
## now (troubles.gd). The neighbourhood still walks and draws them; their hours are their own.
const LEADS := {
	481: {key="feride",name="Feride",role="Kamp şefi",home="Karadere",start=300,end=1230},
	507: {key="seher",name="Seher",role="İskele sorumlusu",home="Gölhisar",start=330,end=1290}
}

const STOPS := {
	shop=["Çamlıgöl Marketi",Vector2(17,-12),Vector2(20,-12)],
	garage=["Çamlıgöl akaryakıt istasyonu",Vector2(-28,-11),Vector2(-24,-11)],
	water=["Nehirköy çeşmesi",Vector2(399,-410),Vector2(401,-410)],
	joinery=["Nehirköy kereste avlusu",Vector2(388,-511),Vector2(392,-511)],
	kitchen=["Karadere kamp mutfağı",Vector2(-11,511),Vector2(-8,511)],
	forest=["Karadere orman yolu",Vector2(-13,505),Vector2(-10,505)],
	dairy=["Yukarıyayla Marketi",Vector2(18,1156),Vector2(21,1156)],
	orchard=["Yayla meyve bahçesi",Vector2(35,1124),Vector2(38,1124)],
	catch=["Gölhisar pazar yeri",Vector2(877,115),Vector2(881,115)],
	pier=["Gölbaşı iskele yolu",Vector2(1062,105),Vector2(1066,105)]
}

## What each says when their place has gone two evenings without enough and tonight's share is still not in (Adım 2).
const HUNGRY := {
	vedat=[1,"İki akşamdır Nehirköy’de sofraya erzak çıkmadı. Kasa getirene bu sefer fazlasını öderler."],
	halil=[1,"Atölyeyi erken kapattık. Depoya iki akşamdır kasa girmedi, aç karnına rende tutulmuyor."],
	yusuf=[2,"İki akşamdır kazan boş kaynıyor. Kuzey Yayla’dan kasa getirene prim veriyorlar."],
	bekir=[2,"Vardiya iki akşam üst üste aç yattı. Erzak gelmezse yarın baltayı kaldıran olmaz."],
	ibrahim=[3,"Yaylada iki akşamdır erzak yetmiyor. Sütle peynir var, gerisi yok."],
	osman=[3,"İki akşamdır market rafı boş. Yol açıkken sefer yapana ücreti artırdılar."],
	ali=[4,"Pazarda iki akşamdır satacak erzak yok. Balık var da ekmek yok."]
}
static func news(key: String, f: Freight) -> String:
	var stock := f.valley.stock
	if HUNGRY.has(key) and f.valley.hungry(HUNGRY[key][0]): return HUNGRY[key][1]
	match key:
		"salih":
			return "Depoda %d kasa bekliyor. Öğlen arabası %d kasa alıyor, gerisi bana kalıyor." % [stock[0],f.valley.capacity()] if stock[0] > 1 else "Raflar dibi gördü. Akşama ancak bize yeter, sabah yenisini hazırlarım."
		"orhan":
			return "Saplanırsan gaza yüklenme. Vinci sağlam bir ağaca sar. Halat kısa gelirse uzununu Salih satıyor." if not f.gear.has("cable") else "Uzun halatı almışsın. Kırk beş metre, çoğu çukurdan çıkarır seni."
		"vedat":
			return "Nehirköy’de erzak bitti. Su var da tencereye koyacak bir şey kalmadı." if not stock[1] else "Bidonun boşsa doldur, çeşme akıyor. Yolda su bulamazsın."
		"halil":
			if not f.crossing.complete(): return "Karşı yakadaki ekip erzak bekliyor. Geçidi Murat bilir, ona sor."
			match f.crossing.plan:
				"light": return "Hafif köprü işi gördü. Ağır kamyonları hâlâ batıdan gönderiyoruz."
				"forest": return "Batı virajından gelenler keresteyi burada indiriyor. Köprü hâlâ kapalı."
			return "Köprüyü onardığınızdan beri kereste sabahına yetişiyor."
		"yusuf":
			if not f.north.open(): return "Köprü açılınca kampta ilk sıcak yemeği ben çıkaracağım."
			return "Her akşam kazana iki kasa gidiyor. Depoda %d kasa kaldı." % stock[2] if stock[2] >= 2 else "Akşama erzak yetmeyecek. Kuzey Yayla’dan dört kasa getirebilir misin?"
		"bekir":
			if f.north.open() and not f.north.cycles: return "Köprü açıldı. İlk vardiyanın kerestesi Çamlıgöl’e gidecek."
			return "İlk vardiya bitti. Tomruk Çamlıgöl’e iniyor." if f.north.cycles else "Önce kiriş, sonra bağlantı demiri. Murat yükü ayırdı mı?"
		"ibrahim":
			if f.tunnel.opened: return "Tünel açıldı. Gölhisar’dan dönen araçlar artık balık da getiriyor."
			return "Yukarıdan haber geldi. " + f.peak.TITLES[f.peak.now] + "."
		"osman":
			return "Markette %d kasa kaldı. Yol açıksa Gölhisar’a da uğra, balık bekliyorlar." % stock[3] if f.peak.last else "İlk erzak kamyonunu bekliyoruz. Karadere’den buraya tırmanmak kolay iş değil."
		"ali":
			if not f.ferry.built: return "İskeleye dört tomruk gelirse şu kıyıya yeniden pazar kurarız."
			return "Pazarda %d kasa erzak var. Gölbaşı balığın kasasına %d lira veriyor." % [stock[4],f.ferry.rate(f.today)]
		"kemal":
			return "İskelede aracı durdur, üç saniye bekle, tahtalar otursun. Karşıda el frenini unutan çok oldu, sen olma." if f.ferry.built else "İskele onarılmadan sefer yok. Sen önce Akdağ’a erzağı çıkar, sonra panoya bakarsın."
	return ""
