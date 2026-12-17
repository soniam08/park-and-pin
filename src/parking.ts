export interface Point { lat: number; lon: number }
export interface Place { name: string; point?: Point | null }
export interface ParkingSpot { id: string; name: string; floor: string; bay: string; note: string; point: Point | null; time: number; demo?: boolean }
export type DisplaySpot = Omit<ParkingSpot, "id" | "time"> & {time: number | null};
export interface ParkingState { spots: ParkingSpot[]; places: Place[]; color: string; model: string }
export interface Tile {left: number; top: number; src: string}
function object(value: unknown): value is Record<string, unknown> {return typeof value==="object" && value!==null;}
function str(value: unknown): string {return typeof value==="string"?value:"";}
function readPoint(v: unknown): Point | null { return object(v)?pointFrom(v.lat,v.lon):null }
const HERE="park-and-pin-v1", CAP=30;
const demo: DisplaySpot={name:"Parking del Meridiano",floor:"−2",bay:"B-24",note:"Junto al ascensor de la zona azul",time:null,demo:true,point:null};
const colors=[["Rosa pétalo","#e795b3"],["Lila lavanda","#bda3df"],["Verde menta","#9dcbb1"],["Amarillo mantequilla","#efd088"],["Azul nube","#a6c1df"]];
const models=["clásico","compacto","furgo"];
const initial=(): ParkingState=>({spots:[],places:[{name:"Cerca de casa"},{name:"Gimnasio"},{name:"Parking del Meridiano"}],color:colors[0][1],model:models[0]});
function pointFrom(lat:unknown,lon:unknown): Point | null{
 const a=String(lat??"").trim().replace("−","-").replace(",","."),b=String(lon??"").trim().replace("−","-").replace(",",".");
 if(!a||!b||!/^[-+]?\d+(?:\.\d+)?$/.test(a)||!/^[-+]?\d+(?:\.\d+)?$/.test(b))return null;
 const x=Number(a),y=Number(b);return Math.abs(x)<=90&&Math.abs(y)<=180?{lat:+x.toFixed(5),lon:+y.toFixed(5)}:null;
}
function mapsLink(record?: {point?:Point | null}){if(!record?.point)return "";const p=pointFrom(record.point.lat,record.point.lon);return p?"https://www.google.com/maps/dir/?api=1&travelmode=walking&destination="+encodeURIComponent(p.lat+","+p.lon):""}
function mapTiles(point?:Point|null,width=320,height=236): Tile[]{
 const p=pointFrom(point?.lat,point?.lon);
 if(!p||Math.abs(p.lat)>85.05)return [];
 const z=17,n=2**z,tile=256,rad=p.lat*Math.PI/180;
 const px=(p.lon+180)/360*n*tile,py=(1-Math.asinh(Math.tan(rad))/Math.PI)/2*n*tile;
 const result=[];
 for(let y=Math.floor((py-height/2)/tile);y<=Math.floor((py+height/2)/tile);y++){
  if(y<0||y>=n)continue;
  for(let x=Math.floor((px-width/2)/tile);x<=Math.floor((px+width/2)/tile);x++){
   const wrapped=(x%n+n)%n;
   result.push({left:x*tile-px,top:y*tile-py,src:"https://tile.openstreetmap.org/"+z+"/"+wrapped+"/"+y+".png"});
  }
 }
 return result;
}
const canMap=(point?:Point|null)=>mapTiles(point,1,1).length>0;
function caption(x:DisplaySpot){return [x.floor&&"Planta "+x.floor,x.bay&&"Plaza "+x.bay,x.note].filter(Boolean).join(" · ")}
function readData(storage:Pick<Storage,"getItem">):ParkingState{
 const base=initial();try{
  const x: unknown=JSON.parse(storage.getItem(HERE)??"null");
  if(!object(x)||!Array.isArray(x.spots)||!Array.isArray(x.places))return base;
  const spots: ParkingSpot[] = x.spots.flatMap((y:unknown) => {
    if(!object(y)||typeof y.name!=="string"||typeof y.time!=="number"||!Number.isFinite(y.time)||Math.abs(y.time)>8640000000000000)return [];
    return [{id:str(y.id),name:y.name,floor:str(y.floor),bay:str(y.bay),note:str(y.note),point:readPoint(y.point),time:y.time}];
  }).slice(0,CAP);
  const places: Place[] = x.places.flatMap((y:unknown) => object(y)&&typeof y.name==="string" ? [{name:y.name,point:readPoint(y.point)}] : []).slice(0,CAP);
  return {spots,places,color:typeof x.color==="string"&&colors.some(p=>p[1]===x.color)?x.color:base.color,model:typeof x.model==="string"&&models.includes(x.model)?x.model:base.model};
 }catch{return base}
}
export {HERE,CAP,demo,colors,models,initial,pointFrom,mapsLink,mapTiles,canMap,caption,readData};
