
let map=L.map('map').setView([-7.2575,112.7521],10);
let marker=null;
let forecastData=[];
let locationLoaded=false;

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18}).addTo(map);

map.on('click',e=>setLocation(e.latlng.lat,e.latlng.lng));

document.getElementById('gpsBtn').onclick=getGPS;
document.getElementById('searchBtn').onclick=searchLocation;

function setLocation(lat,lon){
locationLoaded=true;
if(marker)map.removeLayer(marker);
marker=L.marker([lat,lon]).addTo(map);
map.setView([lat,lon],12);
loadWeather(lat,lon);
}

function getGPS(){
navigator.geolocation.getCurrentPosition(pos=>{
setLocation(pos.coords.latitude,pos.coords.longitude);
});
}

async function searchLocation(){
const q=document.getElementById('locationInput').value;
const url=`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}`;
const res=await fetch(url);
const data=await res.json();
if(!data.length){alert("Lokasi tidak ditemukan");return;}
setLocation(parseFloat(data[0].lat),parseFloat(data[0].lon));
}

async function loadWeather(lat,lon){

const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&forecast_days=2&hourly=temperature_2m,pressure_msl,wind_speed_10m,cloud_cover`;
const res=await fetch(url);
const data=await res.json();

forecastData=createForecast(data.hourly);
renderForecast();
}

function createForecast(hourly){

const now=new Date();
let start=0;

for(let i=0;i<hourly.time.length;i++){
if(new Date(hourly.time[i])>=now){
start=i;
break;
}
}

const list=[];

for(let i=start;i<start+12;i++){

const temp=hourly.temperature_2m[i];
const pressure=hourly.pressure_msl[i];
const wind=hourly.wind_speed_10m[i];
const cloud=hourly.cloud_cover[i];

let score=50;

if(temp>=24&&temp<=30)score+=12;
if(pressure>=1012&&pressure<=1018)score+=10;
if(wind>=3&&wind<=12)score+=8;
if(cloud>=30&&cloud<=70)score+=6;

score=Math.max(5,Math.min(100,score));

list.push({
label:new Date(hourly.time[i]).toLocaleTimeString('id-ID',{hour:'2-digit'}),
temp,pressure,wind,cloud,score
});

}

return list;
}

function lureColor(cloud){

if(cloud>=70)return"Chartreuse / putih";
if(cloud>=40)return"Silver / natural";
return"Chrome / holographic";

}

function fishingTips(score,cloud){

let strategy="";

if(score>=80)strategy="Ikan sangat aktif. Gunakan retrieve cepat.";
else if(score>=65)strategy="Aktivitas ikan bagus. Gunakan retrieve sedang.";
else strategy="Gunakan umpan alami atau retrieve lambat.";

return `
<div>Strategi: ${strategy}</div>
<div>Warna lure cocok: ${lureColor(cloud)}</div>
<div>Spot ideal: dekat struktur (rumput, kayu, batu)</div>
`;
}

function renderForecast(){

if(!locationLoaded) return;

const cur=forecastData[0];

document.getElementById('score').textContent=cur.score+"%";
document.getElementById('statusText').textContent="Prediksi saat ini";

document.getElementById('weatherNow').innerHTML=`
<div>Suhu ${cur.temp}°C</div>
<div>Tekanan ${cur.pressure}</div>
<div>Angin ${cur.wind} km/h</div>
<div>Awan ${cur.cloud}%</div>
`;

document.getElementById('tips').innerHTML=fishingTips(cur.score,cur.cloud);

document.getElementById('forecast').innerHTML=forecastData.map(f=>`
<div class="forecast-item">${f.label}:00 - ${f.score}%</div>
`).join('');


drawChart();

const tides=generateTide();
let tideHtml="<b>Pasang Surut:</b><br>";
tides.forEach(t=>{
tideHtml+=t.time+" - "+t.level+"<br>";
});

document.getElementById('forecast').innerHTML+=
"<div style='margin-top:12px;font-size:14px;color:#9ad'>"+tideHtml+"</div>";

document.getElementById('tips').innerHTML+=
"<div style='margin-top:12px;color:#9ad'><b>AI Feeding Window:</b><br>"+feedingWindow()+"</div>";

}


function drawChart(){

const canvas=document.getElementById('chart');
const ctx=canvas.getContext('2d');

const width=canvas.width;
const height=canvas.height;

ctx.clearRect(0,0,width,height);

const padding=30;
const chartWidth=width-padding*2;
const chartHeight=height-padding*2;

ctx.strokeStyle="#1f3c55";
ctx.lineWidth=1;

for(let i=0;i<=4;i++){
const y=padding+i*(chartHeight/4);
ctx.beginPath();
ctx.moveTo(padding,y);
ctx.lineTo(width-padding,y);
ctx.stroke();
}

ctx.strokeStyle="#34d399";
ctx.lineWidth=3;
ctx.beginPath();

forecastData.forEach((f,i)=>{

const x=padding+i*(chartWidth/(forecastData.length-1));
const y=padding+(1-f.score/100)*chartHeight;

if(i===0)ctx.moveTo(x,y);
else ctx.lineTo(x,y);

});

ctx.stroke();

forecastData.forEach((f,i)=>{

const x=padding+i*(chartWidth/(forecastData.length-1));
const y=padding+(1-f.score/100)*chartHeight;

ctx.beginPath();
ctx.arc(x,y,4,0,Math.PI*2);
ctx.fillStyle="#34d399";
ctx.fill();

ctx.fillStyle="#9ad";
ctx.font="11px Arial";
ctx.fillText(f.label.slice(0,5),x-14,height-5);

});

}
);

ctx.strokeStyle="#34d399";
ctx.lineWidth=3;
ctx.stroke();
}


function generateTide(){

const tides=[];
const now=new Date();

for(let i=0;i<12;i++){

const t=new Date(now.getTime()+i*3600000);

const tide=Math.sin((t.getHours()/24)*Math.PI*2);

let level="Surut";
if(tide>0.4) level="Pasang";
else if(tide>-0.2) level="Menuju pasang";

tides.push({
time:t.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}),
level:level
});

}

return tides;

}


function feedingWindow(){

let bestStart=null;
let bestEnd=null;

forecastData.forEach((f,i)=>{

if(f.score>=70){
if(bestStart===null) bestStart=f.label;
bestEnd=f.label;
}

});

if(bestStart===null){
return "Feeding window lemah dalam 12 jam.";
}

return "Feeding window kuat antara "+bestStart+" - "+bestEnd;

}
