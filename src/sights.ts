// Places worth stopping at. Each lies beside a road, looks at something, and has a bench and a cairn: the player halts there
// and it is theirs, on the map for good. [id, name, near this point, looking at that one]
export type Sight={id:string,name:string,x:number,y:number,z:number,yaw:number}
export const SIGHTS:[string,string,[number,number],[number,number]][]=[
 ['iskele','Göl Terası',[56,8],[55,60]],
 ['turna','Turna Burnu',[1055,102],[1000,112]],
 ['camtepe','Çam Tepesi',[216,102],[55,46]],
 ['daggolu','Dağ Gölü Kıyısı',[-14,610],[-70,655]],
 ['kargecidi','Kar Geçidi',[-400,600],[-70,560]],
 ['kartal','Kartal Kayası',[446,781],[261,858]],
 ['ocak','Ocak Sırtı',[609,540],[600,600]],
 ['nehir','Nehir Kıvrımı',[237,-472],[437,-472]],
 ['canlitepe','Çan Tepesi',[1341,-416],[1156,-493]],
 ['yayla','Yukarı Yayla',[-137,1129],[-60,944]],
 ['plato','Batı Platosu',[-1209,98],[-700,100]],
 ['guney','Güney Ufku',[-105,-1300],[-60,-900]],
 ['sazlik','Sazlık',[-700,-850],[-650,-760]],
 ['kayali','Kayalı Kıyısı',[604,-366],[555,-385]]
]
