// Autoajuste de texto de la capa viva: ningún texto se corta en ninguna zona.
// Estima el ancho real en Montserrat (con margen de seguridad) y reduce la
// letra hasta que el texto cabe en el ancho disponible de su columna.
export function estimateTextWidth(text:string,size:number,weight=800){
 let units=0
 for(const ch of text){
  if(ch===' ')units+=0.34
  else if('iljtfI.,:;!|\''.includes(ch))units+=0.32
  else if(ch>='0'&&ch<='9')units+=0.64
  else if('mwMW'.includes(ch))units+=0.95
  else if(ch>='A'&&ch<='Z')units+=0.74
  else if('áéíóúñü'.includes(ch))units+=0.58
  else units+=0.60
 }
 return units*size*(weight>=700?1.06:1.0)
}
export function fitFontSize(text:string,availWidth:number,maxSize:number,minSize=22,weight=800){
 let size=maxSize
 while(size>minSize&&estimateTextWidth(text,size,weight)>availWidth)size-=1
 return size
}
export function wrappedLines(text:string,availWidth:number,size:number,weight:number){
 let lines=0
 for(const hard of text.split('\n')){
  let line=''
  for(const word of hard.split(/\s+/).filter(Boolean)){
   const candidate=line?`${line} ${word}`:word
   if(estimateTextWidth(candidate,size,weight)<=availWidth){line=candidate;continue}
   if(line)lines+=1
   // Palabra más larga que la columna: se parte por caracteres, nunca se corta.
   let rest=word
   while(estimateTextWidth(rest,size,weight)>availWidth&&rest.length>1){
    let cut=rest.length-1
    while(cut>1&&estimateTextWidth(rest.slice(0,cut),size,weight)>availWidth)cut-=1
    lines+=1;rest=rest.slice(cut)
   }
   line=rest
  }
  lines+=1
 }
 return lines
}
export function fitWrappedFontSize(text:string,availWidth:number,maxSize:number,maxLines:number,minSize=24,weight=800){
 let size=maxSize
 while(size>minSize&&wrappedLines(text,availWidth,size,weight)>maxLines)size-=1
 return size
}
// Fecha completa, nunca con puntos suspensivos: el peor caso en español es
// "Miércoles 30 de septiembre" (día y mes más largos). Todo tamaño de fecha
// se calcula contra ese texto y, si no cabe en una línea, baja a dos líneas
// reduciendo la letra hasta caber entero.
export const LONGEST_DATE='Miércoles 30 de septiembre'
export function fitDateSize(availWidth:number,maxSize:number,maxLines=2){
 const size=fitWrappedFontSize(LONGEST_DATE,availWidth,maxSize,maxLines,18,600)
 return{size,lines:wrappedLines(LONGEST_DATE,availWidth,size,600)}
}
// Columnas contenidas de la fila (franja/marca): todo suma dentro del ancho de la zona.
export function liveRowLayout(zoneW:number,zoneH:number,hasLogo:boolean,hasStatus:boolean){
 const wide=zoneW>=900,short=zoneH<=280
 const padX=wide?48:36,gap=wide?36:24
 const logoW=hasLogo?(wide?150:118):0
 const statusW=hasStatus?(wide?310:220):0
 const columns=(hasLogo?1:0)+1+(hasStatus?1:0)
 const centerW=Math.max(120,zoneW-padX*2-logoW-statusW-gap*(columns-1))
 const statusTextW=Math.max(90,statusW-(wide?32:0)-18-16)
 const centerTextW=Math.max(90,centerW-(hasLogo?32:0))
 return{wide,short,padX,gap,logoW,statusW,centerW,statusTextW,centerTextW}
}

// Capa viva premium por zona (lv2): tamaños calculados para el espacio exacto.
// Hora corta "12:59" + sufijo pequeño; todo cabe en ancho y alto con margen.
export type LivePremium={mode:'fila'|'stack',pad:number,availW:number,logoW:number,branchSize:number,timeSize:number,suffixSize:number,dateSize:number,statusSize:number,detailSize:number,datoSize:number,eyebrowSize:number,gap:number,totalH:number,statusW:number,centerW:number}
export function livePremium(zoneW:number,zoneH:number):LivePremium{
 const fila=zoneH<=420&&zoneW>=900
 if(fila){
  const short=zoneH<=280,big=zoneW>=1600,pad=big?64:48,logoW=big?210:short?150:176,statusW=big?330:short?252:286,gap=big?48:40
  const centerW=zoneW-pad*2-logoW-statusW-gap*2
  // Alto manda: eyebrow + hora + secundario deben caber enteros (1920x180 incluido).
  const timeCap=Math.max(52,Math.floor((zoneH-92)/1.02))
  const timeSize=Math.min(timeCap,fitFontSize('12:59',(centerW-104)/1.08,big?140:short?84:128,40))
  const statusSize=fitFontSize('Abierto',(statusW-76)/1.08,big?56:short?44:52,30)
  const detailSize=fitFontSize('hasta 18:00',(statusW-76)/1.08,big?40:short?32:38,24,600)
  // Secundario (fecha): columna central menos borde, etiqueta HOY y separación.
  const dateSize=fitDateSize(Math.max(120,centerW-36-104),big?40:34,2).size;const datoSize=big?38:short?28:32
  const totalH=Math.round(22*1.2+8+timeSize*.98+12+Math.max(dateSize,datoSize)*1.15*2);return{mode:'fila',pad,availW:zoneW-pad*2,logoW:Math.min(logoW,Math.floor((zoneH-24)/.348)),branchSize:26,timeSize,suffixSize:Math.round(timeSize*.3),dateSize,statusSize:Math.min(statusSize,Math.max(34,Math.floor((zoneH-70)/1.5))),detailSize,datoSize,eyebrowSize:22,gap,totalH:Math.min(totalH,zoneH),statusW,centerW}
 }
 const wide=zoneW>=900,cuadro=zoneH<760
 let pad=wide?80:52;const availW=zoneW-pad*2
 let logoW=Math.min(availW,wide?(zoneH>=1400?400:340):cuadro?196:238)
 let branchSize=fitWrappedFontSize('SUCURSAL SAN MIGUEL DE ALLENDE',availW,wide?32:27,2,20,800)
 let timeSize=fitFontSize('12:59',(availW-104)/1.08,wide?(zoneH>=1400?210:176):cuadro?104:138,44)
 timeSize=Math.min(timeSize,Math.floor((availW-16)/4.15)) // hora + sufijo p.m. caben enteros
 let dateSize=fitDateSize(availW,wide?42:cuadro?31:36,2).size
 let statusSize=fitFontSize('Abierto',availW-40,wide?50:cuadro?40:46,30)
 let detailSize=fitFontSize('hasta 18:00',availW-40,wide?38:cuadro?31:36,24,600)
 let datoSize=wide?40:cuadro?33:37
 let eyebrowSize=wide?25:23
 let gap=wide?58:cuadro?24:42
 const total=()=>pad*2+logoW*.348+16+branchSize*1.25*2+gap+timeSize+14+dateSize*1.22*2+gap+36+statusSize*1.15+detailSize*1.2+24+eyebrowSize*1.2+8+datoSize*1.18*2
 let guard=0
 while(total()>zoneH&&guard++<240){timeSize=Math.max(36,timeSize-4);logoW=Math.max(84,logoW-8);gap=Math.max(6,gap-3);pad=Math.max(22,pad-3);dateSize=Math.max(20,dateSize-1);datoSize=Math.max(20,datoSize-1);detailSize=Math.max(26,detailSize-1);branchSize=Math.max(16,branchSize-1);statusSize=Math.max(38,statusSize-1);eyebrowSize=Math.max(20,eyebrowSize-1)}
 return{mode:'stack',pad,availW,logoW,branchSize,timeSize,suffixSize:Math.round(timeSize*.3),dateSize,statusSize,detailSize,datoSize,eyebrowSize,gap,totalH:Math.round(total()),statusW:availW,centerW:availW}
}

// Bienvenida premium por zona (wc2): cabe en cualquier formato y espacio,
// vertical u horizontal. Composición libre según la medida exacta:
// fila (franjas anchas y bajas), split (ancha con foto lateral) o stack.
// Blanco editorial, logo real, nada se corta ni se encima: los tamaños se
// calculan contra los textos más largos (sucursal, dirección, fecha).
export const WELCOME_LONGEST={title:'Bienvenido a OBS San Miguel de Allende',brands:'Pinturas Osel · Sika · Panel Rey',address:'Lib. Ignacio Zaragoza 178, Centro, C.P. 61608, Pátzcuaro, Mich.',status:'Abierto hasta 18:00',whatsapp:'WhatsApp 443 471 9644',date:'Miércoles, 30 de septiembre, 12:59 p.m.'}
export type WelcomePremium={mode:'fila'|'split'|'stack',pad:number,gap:number,availW:number,contentW:number,logoW:number,photoW:number,photoH:number,showPhoto:boolean,showBrands:boolean,showAddress:boolean,showDate:boolean,titleSize:number,titleLines:number,brandSize:number,addressSize:number,pillSize:number,dateSize:number,totalH:number,metaW:number}
export function welcomePremium(zoneW:number,zoneH:number):WelcomePremium{
 const T=WELCOME_LONGEST
 if(zoneH<=380&&zoneW>=900){ // fila: logo | bienvenida | estado/whatsapp/fecha
  const pad=zoneW>=1600?56:44,gap=zoneW>=1600?40:32,metaW=zoneW>=1600?380:362
  const logoW=Math.min(zoneW>=1600?300:150,Math.floor((zoneH-56)/.348))
  const contentW=zoneW-pad*2-logoW-metaW-gap*2
  let titleSize=fitWrappedFontSize(T.title,contentW-36,zoneH>=320?64:52,2,26)
  const titleLines=wrappedLines(T.title,contentW-36,titleSize,800)
  const brandSize=fitFontSize(T.brands,contentW-36,30,20,600)
  const pillSize=Math.min(fitFontSize(T.status,metaW-32-76,30,18),fitFontSize(T.whatsapp,metaW-32-76,30,18))
  const dateSize=fitWrappedFontSize(T.date,metaW-32,26,2,18,600)
  const totalH=Math.round(Math.max(logoW*.348,titleLines*titleSize*1.08+14+brandSize*1.25,pillSize*1.2*2+28+dateSize*1.2*2+20))
  return{mode:'fila',pad,gap,availW:zoneW-pad*2,contentW,logoW,photoW:0,photoH:0,showPhoto:false,showBrands:true,showAddress:false,showDate:true,titleSize,titleLines,brandSize,addressSize:0,pillSize,dateSize,totalH:Math.min(totalH,zoneH),metaW}
 }
 if(zoneW>=1200&&zoneH>=520){ // split: texto a la izquierda, foto a la derecha
  const pad=72,gap=64,photoW=Math.round(zoneW*.34),photoH=zoneH-pad*2
  const contentW=zoneW-pad*2-photoW-gap
  let logoW=Math.min(contentW,380),titleSize=fitWrappedFontSize(T.title,contentW,84,3,34)
  let brandSize=fitFontSize(T.brands,contentW,36,22,600)
  let addressSize=fitWrappedFontSize(T.address,contentW,34,2,22,600)
  let pillSize=Math.min(fitFontSize(T.status,contentW-76,32,22),fitFontSize(T.whatsapp,contentW-76,32,22))
  let dateSize=fitWrappedFontSize(T.date,contentW,30,2,20,600)
  let g=30
  const total=()=>logoW*.348+g+wrappedLines(T.title,contentW,titleSize,800)*titleSize*1.08+g*.7+brandSize*1.25+12+addressSize*1.25*wrappedLines(T.address,contentW,addressSize,600)+g+pillSize*1.2+28+g*.8+dateSize*1.2*wrappedLines(T.date,contentW,dateSize,600)
  let guard=0
  while(total()>zoneH-pad*2&&guard++<200){titleSize=Math.max(30,titleSize-2);logoW=Math.max(140,logoW-10);g=Math.max(10,g-2);brandSize=Math.max(20,brandSize-1);addressSize=Math.max(20,addressSize-1);pillSize=Math.max(20,pillSize-1);dateSize=Math.max(18,dateSize-1)}
  return{mode:'split',pad,gap:g,availW:zoneW-pad*2,contentW,logoW,photoW,photoH,showPhoto:true,showBrands:true,showAddress:true,showDate:true,titleSize,titleLines:wrappedLines(T.title,contentW,titleSize,800),brandSize,addressSize,pillSize,dateSize,totalH:Math.round(total()+pad*2),metaW:0}
 }
 // stack: zonas verticales, columnas y módulos
 const pad=zoneW>=900?72:48,availW=zoneW-pad*2
 const showPhoto=zoneH>=760,showAddress=zoneH>=900,showDate=zoneH>=620
 let photoH=showPhoto?Math.min(Math.round(zoneH*.24),Math.round(availW*.44)):0
 let logoW=Math.min(availW,zoneH>=1400?460:zoneH>=900?360:280)
 let titleSize=fitWrappedFontSize(T.title,availW,zoneH>=1400?92:72,3,30)
 let brandSize=fitFontSize(T.brands,availW,38,20,600)
 let addressSize=showAddress?fitWrappedFontSize(T.address,availW,36,3,22,600):0
 let pillSize=Math.min(fitFontSize(T.status,availW-76,34,20),fitFontSize(T.whatsapp,availW-76,34,20))
 let dateSize=showDate?fitWrappedFontSize(T.date,availW,30,2,18,600):0
 let gap=zoneH>=1200?36:26
 const pillRows=availW<820?2:1
 const total=()=>pad*2+(showPhoto?photoH+gap:0)+logoW*.348+gap+wrappedLines(T.title,availW,titleSize,800)*titleSize*1.08+gap*.7+brandSize*1.25+(showAddress?12+addressSize*1.25*wrappedLines(T.address,availW,addressSize,600):0)+gap+(pillSize*1.2+28)*pillRows+(pillRows>1?14:0)+(showDate?gap*.8+dateSize*1.2*wrappedLines(T.date,availW,dateSize,600):0)
 let guard=0
 while(total()>zoneH&&guard++<240){titleSize=Math.max(26,titleSize-2);logoW=Math.max(110,logoW-10);photoH=Math.max(0,photoH-12);gap=Math.max(8,gap-2);brandSize=Math.max(18,brandSize-1);addressSize=Math.max(18,addressSize-1);pillSize=Math.max(18,pillSize-1);dateSize=Math.max(16,dateSize-1)}
 return{mode:'stack',pad,gap,availW,contentW:availW,logoW,photoW:availW,photoH,showPhoto:showPhoto&&photoH>80,showBrands:true,showAddress,showDate,titleSize,titleLines:wrappedLines(T.title,availW,titleSize,800),brandSize,addressSize,pillSize,dateSize,totalH:Math.round(total()),metaW:0}
}
