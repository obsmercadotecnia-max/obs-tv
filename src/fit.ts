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
function wrappedLines(text:string,availWidth:number,size:number,weight:number){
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
  const short=zoneH<=280,pad=48,logoW=short?150:176,statusW=short?252:286,gap=40
  const centerW=zoneW-pad*2-logoW-statusW-gap*2
  const timeSize=fitFontSize('12:59',(centerW-104)/1.08,short?84:128,40)
  const statusSize=fitFontSize('Abierto',(statusW-76)/1.08,short?44:52,30)
  const detailSize=fitFontSize('hasta 18:00',(statusW-76)/1.08,short?32:38,24,600)
  return{mode:'fila',pad,availW:zoneW-pad*2,logoW,branchSize:26,timeSize,suffixSize:Math.round(timeSize*.3),dateSize:30,statusSize,detailSize,datoSize:short?28:32,eyebrowSize:22,gap,totalH:zoneH,statusW,centerW}
 }
 const wide=zoneW>=900,cuadro=zoneH<760
 let pad=wide?80:52;const availW=zoneW-pad*2
 let logoW=Math.min(availW,wide?(zoneH>=1400?400:340):cuadro?196:238)
 let branchSize=fitWrappedFontSize('SUCURSAL SAN MIGUEL DE ALLENDE',availW,wide?32:27,2,20,800)
 let timeSize=fitFontSize('12:59',(availW-104)/1.08,wide?(zoneH>=1400?210:176):cuadro?104:138,44)
 let dateSize=wide?42:cuadro?31:36
 let statusSize=fitFontSize('Abierto',availW-40,wide?50:cuadro?40:46,30)
 let detailSize=fitFontSize('hasta 18:00',availW-40,wide?38:cuadro?31:36,24,600)
 let datoSize=wide?40:cuadro?33:37
 let eyebrowSize=wide?25:23
 let gap=wide?58:cuadro?24:42
 const total=()=>pad*2+logoW*.348+16+branchSize*1.25*2+gap+timeSize+14+dateSize*1.22*2+gap+36+statusSize*1.15+detailSize*1.2+24+eyebrowSize*1.2+8+datoSize*1.18*2
 let guard=0
 while(total()>zoneH&&guard++<90){timeSize=Math.max(46,timeSize-4);logoW=Math.max(132,logoW-8);gap=Math.max(12,gap-3);pad=Math.max(34,pad-3);dateSize=Math.max(25,dateSize-1);datoSize=Math.max(27,datoSize-1);detailSize=Math.max(27,detailSize-1);branchSize=Math.max(20,branchSize-1)}
 return{mode:'stack',pad,availW,logoW,branchSize,timeSize,suffixSize:Math.round(timeSize*.3),dateSize,statusSize,detailSize,datoSize,eyebrowSize,gap,totalH:Math.round(total()),statusW:availW,centerW:availW}
}
