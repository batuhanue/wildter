extends RefCounted
## Save keys are permanent. The first two residents have story-driven routes.
const PEOPLE := [
	{key="cem",name="Cem Usta",role="Kereste ustası",home="Çamlıgöl",coat="828994",cap="df9944"},
	{key="murat",name="Murat",role="Kereste sürücüsü",home="Nehirköy",coat="aeb6bb",cap="358d90"},
	{key="salih",name="Salih",role="Bakkal",home="Çamlıgöl",coat="5e896c",cap="d8bd88",
		work="shop",start=7,end=21,intro="Ben Salih. Sabah altıda sandıkları sayar, yedide dükkânı açarım."},
	{key="orhan",name="Orhan",role="Tamirci",home="Çamlıgöl",coat="49688b",cap="aa5038",
		work="garage",start=8,end=19,intro="Orhan ben. Babam bu istasyonu kurduğunda burada tek bir toprak yol vardı."},
	{key="vedat",name="Vedat",role="Su tesisatçısı",home="Nehirköy",coat="638994",cap="cc9240",
		work="water",start=6,end=16,intro="Adım Vedat. Köyün suyuna ben bakıyorum. Kışın ilk donan şu çeşmenin borusu."},
	{key="halil",name="Halil",role="Marangoz",home="Nehirköy",coat="a7744b",cap="634b3c",
		work="joinery",start=8,end=18,intro="Ben Halil. Şu keresteden geçen yıl okulun sıralarını yaptık."},
	{key="yusuf",name="Yusuf",role="Kamp aşçısı",home="Karadere",coat="e4d6b9",cap="fff3df",
		work="kitchen",start=5,end=20,intro="Yusuf ben. Kazanın başına benden önce bir tek sabah ayazı gelir."},
	{key="bekir",name="Bekir",role="Orman işçisi",home="Karadere",coat="537253",cap="e58929",
		work="forest",start=6,end=17,intro="Ben Bekir. Çamlıgöl’e inen tomruklara şu baltayla işaret koyarım."},
	{key="ibrahim",name="İbrahim",role="Sütçü",home="Akdağ",coat="829aab",cap="eece97",
		work="dairy",start=5,end=14,intro="İbrahim ben. Sabah sağımından sonra ilk işim sütü yayla marketine indirmek."},
	{key="osman",name="Osman",role="Meyve yetiştiricisi",home="Akdağ",coat="9e624c",cap="c9ad69",
		work="orchard",start=7,end=18,intro="Ben Osman. Şuradaki ilk ağacı dedem dikmiş. Hâlâ en tatlı meyve ondan çıkar."},
	{key="ali",name="Ali",role="Balıkçı",home="Gölhisar",coat="467e86",cap="be6338",
		work="catch",start=5,end=17,intro="Ben Ali. Turna Gölü’ne sis çökünce kıyıyı kürek sesinden bulurum."},
	{key="kemal",name="Kemal",role="Feribot kaptanı",home="Gölbaşı",coat="415573",cap="e2e3dc",
		work="pier",start=6,end=22,intro="Kemal Kaptan derler. Bu gölü ilk kez babamın kayığıyla geçtim."}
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
			return "Depoda %d kasa var. Öğlen sevkiyatının kapasitesi %d kasa." % [stock[0],f.valley.capacity()] if stock[0] > 1 else "Akşama ancak kendimize yeter. Sabah yeni erzak hazırlayacağız."
		"orhan":
			return "Çekişi kaybedersen vinci sağlam bir ağaca bağla. Uzun halatı markette bulursun." if not f.gear.has("cable") else "Uzun halatı takmışsın. Artık kırk beş metreye kadar uzanır."
		"vedat":
			return "Nehirköy’de erzak bitti. Su var da tencereye koyacak bir şey kalmadı." if not stock[1] else "Çeşmenin suyu soğuktur. Yola çıkmadan bidonunu doldur."
		"halil":
			if not f.crossing.complete(): return "Karşı yakadaki ekibe erzak lazım. Murat sana geçidi anlatır."
			match f.crossing.plan:
				"light": return "Hafif köprü işi gördü. Ağır kamyonları hâlâ batıdan gönderiyoruz."
				"forest": return "Batı virajından gelenler keresteyi burada indiriyor. Köprü hâlâ kapalı."
			return "Köprüyü onardığınızdan beri kereste sabahına yetişiyor."
		"yusuf":
			if not f.north.open(): return "Köprü açılınca kampta ilk sıcak yemeği ben çıkaracağım."
			return "Akşam iki kasa harcıyoruz. Depoda %d kasa kaldı." % stock[2] if stock[2] >= 2 else "Akşama erzak yetmeyecek. Kuzey Yayla’dan dört kasa getirebilir misin?"
		"bekir":
			if f.north.open() and not f.north.cycles: return "Köprüyü açtık. İlk vardiyanın kerestesi Çamlıgöl’e gidecek."
			return "İlk vardiyayı bitirdik. Tomrukları her seferinde Çamlıgöl’e yolluyoruz." if f.north.cycles else "Önce köprünün kirişleri, sonra bağlantı parçaları gerekiyor. Murat yükleri ayırdı mı?"
		"ibrahim":
			if f.tunnel.opened: return "Tünel açıldı. Gölhisar’dan dönen araçlar artık balık da getiriyor."
			return "Yukarıdan haber geldi. " + f.peak.TITLES[f.peak.now] + "."
		"osman":
			return "Yayla marketinde %d kasa kaldı. Yolu açık bulursan Gölhisar’a da uğra." % stock[3] if f.peak.last else "İlk erzak kamyonunu bekliyoruz. Karadere’den buraya tırmanmak kolay iş değil."
		"ali":
			if not f.ferry.built: return "İskeleye dört tomruk gelirse şu kıyıya yeniden pazar kurarız."
			return "Pazarda %d kasa erzak var. Gölbaşı balığın kasasına %d lira veriyor." % [stock[4],f.ferry.rate(f.today)]
		"kemal":
			return "Yüklü araçla iskelede üç saniye dur. Karşıya geçince el frenini indirmeyi unutma." if f.ferry.built else "İskele onarılana kadar sefer yok. Akdağ’a ilk erzağı götürdükten sonra panoya bak."
	return ""
