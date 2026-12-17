import { HERE, CAP, demo, colors, models, pointFrom, mapsLink, mapTiles, canMap, caption, readData, type Place, type Point, type ParkingSpot, type DisplaySpot } from "./parking.js";
// IDs in the static page define the precise DOM interface.
type IdElements = {
  "quick-gps": HTMLElementTagNameMap["button"];
  "open-save": HTMLElementTagNameMap["button"];
  "example": HTMLElementTagNameMap["button"];
  "customize": HTMLElementTagNameMap["button"];
  "last-date": HTMLElementTagNameMap["time"];
  "last-map": HTMLElementTagNameMap["button"];
  "route": HTMLElementTagNameMap["a"];
  "add-place": HTMLElementTagNameMap["button"];
  "parking-dialog": HTMLElementTagNameMap["dialog"];
  "parking-form": HTMLElementTagNameMap["form"];
  "spot": HTMLElementTagNameMap["input"];
  "floor": HTMLElementTagNameMap["input"];
  "bay": HTMLElementTagNameMap["input"];
  "note": HTMLElementTagNameMap["input"];
  "is-favorite": HTMLElementTagNameMap["input"];
  "gps": HTMLElementTagNameMap["button"];
  "draft-map": HTMLElementTagNameMap["button"];
  "manual": HTMLElementTagNameMap["details"];
  "latitude": HTMLElementTagNameMap["input"];
  "longitude": HTMLElementTagNameMap["input"];
  "place-dialog": HTMLElementTagNameMap["dialog"];
  "place-form": HTMLElementTagNameMap["form"];
  "place-name": HTMLElementTagNameMap["input"];
  "car-dialog": HTMLElementTagNameMap["dialog"];
  "model": HTMLElementTagNameMap["select"];
  "record-dialog": HTMLElementTagNameMap["dialog"];
  "record-date": HTMLElementTagNameMap["time"];
  "record-map": HTMLElementTagNameMap["button"];
  "record-route": HTMLElementTagNameMap["a"];
  "map-dialog": HTMLElementTagNameMap["dialog"];
  "map-external": HTMLElementTagNameMap["a"];
};
function $<K extends string>(id: K): K extends keyof IdElements ? IdElements[K] : HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error("Missing element: "+id);
  return element as K extends keyof IdElements ? IdElements[K] : HTMLElement;
}
function create<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = ""): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), {textContent:text, className});
}

 const date=new Intl.DateTimeFormat("es-ES",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
 let store=readData({getItem:key=>window.localStorage.getItem(key)}),showDemo=false,pending=false,geoTicket=0;
 const make=create;
 const geoDefault="En un garaje, la planta y la plaza suelen ser más útiles que el GPS.";
 const ident=()=>window.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
 function announce(msg:string){$("global").hidden=!msg;$("global").textContent=msg;}
 function save(){try{localStorage.setItem(HERE,JSON.stringify(store));return true;}catch{announce("No se pudo guardar en el navegador; los cambios se mantendrán solo hasta que cierres esta página.");return false;}}
 function link(node:HTMLAnchorElement,x?:DisplaySpot){const href=mapsLink(x);node.hidden=!href;if(href)node.href=href;else node.removeAttribute("href");}
 function when(node:HTMLTimeElement,x?:DisplaySpot){node.hidden=!x?.time;if(x?.time){node.dateTime=new Date(x.time).toISOString();node.textContent=date.format(x.time);}else{node.textContent="";node.removeAttribute("datetime");}}
 function motion(){const car=$("car");car.classList.add("parked");requestAnimationFrame(()=>requestAnimationFrame(()=>car.classList.remove("parked")));}
 function carStyle(){$("art").style.setProperty("--car",store.color);$("art").dataset.model=store.model;$("model").value=store.model;}
 const draftPoint=()=>pointFrom($("latitude").value,$("longitude").value);
 function syncDraftMap(){$("draft-map-row").hidden=!canMap(draftPoint());}
 function bindMap(id:"last-map"|"record-map",note:string,x?:DisplaySpot){const point=x?.point, enabled=canMap(point);$(id).hidden=!enabled;$(note).hidden=!enabled;$(id).onclick=enabled?()=>showMap(point):null;}
 function showMap(point?:Point|null){
  if(!point||!canMap(point))return;
  const panel=make("div","","map-window");panel.setAttribute("role","img");panel.setAttribute("aria-label","Mapa con el pin de la ubicación guardada en el centro");
  const pin=make("span","","map-pin");pin.setAttribute("aria-hidden","true");panel.append(pin);
  const attribution=make("a","© OpenStreetMap","map-credit");attribution.href="https://www.openstreetmap.org/copyright";attribution.target="_blank";attribution.rel="noopener noreferrer";
  const issue=make("p","","map-issue");issue.setAttribute("role","status");
  const wrap=make("div","","map-wrap");wrap.append(panel,attribution,issue);$("map-frame").replaceChildren(wrap);
  $("map-dialog").showModal();
  $("map-external").href="https://www.openstreetmap.org/?mlat="+encodeURIComponent(point.lat)+"&mlon="+encodeURIComponent(point.lon)+"#map=17/"+encodeURIComponent(point.lat)+"/"+encodeURIComponent(point.lon);
  for(const entry of mapTiles(point,panel.clientWidth||320,panel.clientHeight||236)){
   const tile=make("img","","map-tile");tile.alt="";tile.referrerPolicy="strict-origin-when-cross-origin";tile.decoding="async";
   tile.style.left="calc(50% + "+entry.left+"px)";tile.style.top="calc(50% + "+entry.top+"px)";
   tile.onerror=()=>{issue.textContent="No se ha podido dibujar el mapa completo. Puedes abrirlo aparte.";};
   tile.src=entry.src;panel.append(tile);
  }
 }
 $("map-dialog").addEventListener("close",()=>{$("map-frame").replaceChildren();$("map-external").removeAttribute("href");});
 $("draft-map").onclick=()=>showMap(draftPoint());
 for(const id of ["latitude","longitude"])$(id).addEventListener("input",syncDraftMap);
 function render(){
  carStyle();const x=showDemo?demo:store.spots[0];
  $("last-title").textContent=x?.demo?"Ejemplo · "+x.name:x?.name??"Tu coche aún no tiene un pin.";
  $("last-detail").textContent=x?caption(x)||(x.point?"Ubicación guardada.":"Sin planta, plaza ni nota."):"Cuando aparques, guarda el sitio y lo verás aquí.";
  $("example").textContent=showDemo?"Cerrar ejemplo":"Probar un ejemplo";
  when($("last-date"),x);link($("route"),x);bindMap("last-map","last-map-note",x);
  $("places").replaceChildren();
  for(const place of store.places){
   const b=make("button",place.name,"chip");b.type="button";b.onclick=()=>openParking(place);$("places").append(b);
  }
  $("count").textContent=String(store.spots.length);$("empty").hidden=store.spots.length>0;
  $("history").replaceChildren();
  for(const item of store.spots){
   const li=make("li"),b=make("button",item.name,"history-item"),t=make("small",date.format(item.time)+(item.bay?" · "+item.bay:"")),del=make("button","Quitar","danger");
   b.type=del.type="button";b.append(t);b.onclick=()=>record(item);del.setAttribute("aria-label","Quitar aparcamiento: "+item.name);
   del.onclick=()=>{if(!window.confirm("¿Quitar este aparcamiento del historial?"))return;store.spots=store.spots.filter(x=>x.id!==item.id);const ok=save();render();if(ok)announce("Aparcamiento quitado.");};
   li.append(b,del);$("history").append(li);
  }
 }
 function record(x:ParkingSpot){$("record-title").textContent=x.name;$("record-detail").textContent=caption(x)||(x.point?"Ubicación guardada.":"Sin planta, plaza ni nota.");when($("record-date"),x);link($("record-route"),x);bindMap("record-map","record-map-note",x);$("record-dialog").showModal();}
 function openParking(place:Place|null){
  $("parking-form").reset();$("save-error").textContent="";$("geo-message").textContent=geoDefault;$("manual").open=false;$("gps").disabled=false;geoTicket++;pending=false;
  if(place){$("spot").value=place.name;if(place.point){$("latitude").value=String(place.point.lat);$("longitude").value=String(place.point.lon);$("geo-message").textContent="Coordenadas del sitio guardado. Puedes actualizarlas.";}}
  syncDraftMap();$("parking-dialog").showModal();(place?$("floor"):$("spot")).focus();
 }
 function addFavorite(name:string,point:Point|null){const key=name.toLocaleLowerCase("es");const existing=store.places.find(p=>p.name.toLocaleLowerCase("es")===key);if(existing){if(point)existing.point=point;return false;}if(store.places.length>=CAP)return false;store.places.push({name,point});return true;}
 $("open-save").onclick=()=>openParking(null);
 $("example").onclick=()=>{showDemo=!showDemo;render();if(showDemo)motion();};
 $("quick-gps").onclick=()=>{openParking(null);requestGPS();};
 $("parking-dialog").addEventListener("close",()=>{geoTicket++;pending=false;});
 function requestGPS(){
  if(pending)return;
  if(!navigator.geolocation){$("geo-message").textContent="El GPS no está disponible aquí. Puedes guardar el nombre, la planta y la plaza igualmente.";$("manual").open=true;return;}
  pending=true;$("gps").disabled=true;$("geo-message").textContent="Buscando tu ubicación…";
  const ticket=++geoTicket;
  const done=()=>{if(ticket!==geoTicket||!$("parking-dialog").open)return false;pending=false;$("gps").disabled=false;return true;};
  navigator.geolocation.getCurrentPosition(r=>{if(!done())return;
    const p=pointFrom(r.coords.latitude,r.coords.longitude);if(!p){$("geo-message").textContent="No se obtuvieron coordenadas válidas.";$("manual").open=true;return;}
    $("latitude").value=String(p.lat);$("longitude").value=String(p.lon);syncDraftMap();
    const error=Math.round(r.coords.accuracy);
    $("geo-message").textContent=Number.isFinite(error)?"Ubicación anotada · precisión aproximada: "+error+" m.":"Ubicación anotada.";
  },()=>{if(!done())return;$("geo-message").textContent="No pude obtener la ubicación. Puedes anotar el sitio o introducir las coordenadas.";$("manual").open=true;},{enableHighAccuracy:true,timeout:8500,maximumAge:0});
 }
 $("gps").onclick=requestGPS;
 $("parking-form").onsubmit=e=>{
  e.preventDefault();const name=$("spot").value.trim(),floor=$("floor").value.trim(),bay=$("bay").value.trim(),note=$("note").value.trim(),lat=$("latitude").value,lon=$("longitude").value,point=pointFrom(lat,lon);
  if((lat.trim()||lon.trim())&&!point){$("manual").open=true;$("save-error").textContent="Escribe una latitud entre −90 y 90 y una longitud entre −180 y 180, o deja ambas vacías.";$("latitude").focus();return;}
  if(!name&&!point&&!floor&&!bay&&!note){$("save-error").textContent="Añade un nombre, una ubicación o alguna pista.";$("spot").focus();return;}
  if($("is-favorite").checked&&!name){$("save-error").textContent="Pon un nombre para guardarlo en Mis sitios.";$("spot").focus();return;}
  store.spots.unshift({id:ident(),name:name||"Mi coche",floor,bay,note,point,time:Date.now()});store.spots=store.spots.slice(0,CAP);
  if($("is-favorite").checked)addFavorite(name,point);showDemo=false;const ok=save();$("parking-dialog").close();render();motion();if(ok)announce("Aparcamiento guardado.");
 };
 $("add-place").onclick=()=>{$("place-form").reset();$("place-dialog").showModal();$("place-name").focus();};
 $("place-form").onsubmit=e=>{e.preventDefault();const n=$("place-name").value.trim();if(!n)return;const added=addFavorite(n,null),ok=save();$("place-dialog").close();render();if(ok)announce(added?"Sitio guardado.":"El sitio ya está guardado o la lista está llena.");};
 function swatches(){for(const item of $("colors").querySelectorAll<HTMLButtonElement>("button"))item.setAttribute("aria-pressed",String(item.dataset.color===store.color));}
 for(const [name,value] of colors){const b=make("button","","swatch");b.type="button";b.style.setProperty("--sw",value);b.dataset.color=value;b.setAttribute("aria-label",name);b.title=name;b.onclick=()=>{store.color=value;save();carStyle();swatches();motion();};$("colors").append(b);}
 $("customize").onclick=()=>{swatches();$("car-dialog").showModal();};
 $("model").onchange=()=>{if(!models.includes($("model").value))return;store.model=$("model").value;save();carStyle();motion();};
 for(const b of document.querySelectorAll<HTMLButtonElement>("[data-close]"))b.onclick=()=>{const dialog=document.getElementById(b.dataset.close??"");if(dialog instanceof HTMLDialogElement)dialog.close();};
 render();
