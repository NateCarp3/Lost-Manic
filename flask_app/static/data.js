/* Lost Maniac catalogue, copied from the live store on 26 Dec 2026. On Shopify this comes from the store itself. */
const SZ5=['S','M','L','XL','2XL'],SZ4=['S','M','L','XL'];
const seq=(a,step,n)=>Array.from({length:n},(_,i)=>a+step*i);
const PIECES=[
{id:'nj-sunfade-pullover',img:'hood',alt:'Black sunfaded pullover hoodie with red and yellow Lost Maniac New Jersey lettering',name:'Lost Maniac NJ Sunfade Pull-over Hoodie',short:'NJ Sunfade Pullover',kind:'Tops',price:100,color:'Black',gsm:'400 gsm',fit:'Loose',sizes:SZ5,v:seq(53021188391128,32768,5),
 text:'Heavyweight hoodie with a drop shoulder, a kangaroo pocket and a textured monkey wash. Lettering runs across the chest and down both sleeves.',
 cm:{Length:[70,72,74,76,78],Shoulder:[57,58.5,60,61.5,63],Chest:[67,69,71,73,75],Sleeve:[61,62,63,64,65]}},
{id:'nj-sunfade-zip',img:'zip',alt:'Black sunfaded zip hoodie with a small red and yellow chest crest',name:'Lost Maniac NJ Sunfade Zipper Hoodie',short:'NJ Sunfade Zip',kind:'Tops',price:80,color:'Black',gsm:'355 gsm',fit:'Loose',sizes:SZ5,v:seq(53021211492568,32768,5),
 text:'Soft, vintage-inspired zip hoodie with a sunfaded finish. The two-way zip opens from the top or the hem.',
 cm:{Length:[63,64.5,66,67.5,69],Shoulder:[57,59,61,63,65],Chest:[62,64,66,68,70],Sleeve:[57,58,59,60,61]}},
{id:'last-good-year-ringer',img:'ring',alt:'White ringer T-shirt with black collar, cuffs and contrast stitching',name:'Last Good Year Stitched Ringer T-Shirt',short:'Last Good Year Ringer',kind:'Tops',price:65,color:'White with black',gsm:'240 gsm',fit:'Loose',sizes:SZ4,v:seq(53004784861400,32768,4),
 text:'Oversized ringer with sharp contrast topstitching. Script on the chest, Club 1999 across the back.',
 cm:{Length:[72,74,76,78],Shoulder:[51,53,55,57],Chest:[56,58,60,62],Sleeve:[22,23,24,25]}},
{id:'slub-cotton-tee',img:'tee',alt:'White slub cotton T-shirt with a drawing of a tired man brushing his teeth',name:'Slub Cotton White Tee',short:'Slub Cotton Tee',kind:'Tops',price:70,color:'White',gsm:'100 gsm',fit:'Slightly cropped',sizes:SZ5,v:seq(53019020460248,32768,5),
 text:'100% slub cotton with a soft interior and a slightly cropped fit. Made in the USA.',cm:null},
{id:'girls-club-raglan',img:'girl',alt:'Apricot fitted raglan T-shirt with red stitching and a Good Girl Girls Club graphic',name:'Girl Girls Club Stitch Raglan T-Shirt',short:'Girls Club Raglan',kind:'Tops',price:50,color:'Apricot',gsm:'210 gsm',fit:'Bodycon',sizes:SZ4,v:seq(52995480191192,32768,4),
 text:'Y2K-inspired women’s tee with short raglan sleeves, bold contrast topstitching and a fitted shape.',
 cm:{Length:[53,54,55,56],Chest:[38.5,40.5,42.5,44.5],Sleeve:[20,21.2,22.4,23.6]}},
{id:'nj-washed-sweatpants',img:'pant',alt:'Black vintage washed sweatpants with a small red and yellow crest',name:'Lost Maniac NJ Vintage Washed Sweatpants',short:'NJ Washed Sweatpants',kind:'Bottoms',price:85,color:'Black',gsm:'355 gsm',fit:'Loose',sizes:SZ5,v:seq(53021137764568,32768,5),
 text:'Loose sweatpants with a drawstring waist and a textured monkey wash, made to sit with the NJ hoodies.',
 cm:{Length:[97,99,101,103,105],Waist:[34,36,38,40,42],Hip:[56,58,60,62,64]}},
{id:'raw-edge-shorts',img:'short',alt:'Grey heavyweight fleece shorts with raw edges and a small Lost Maniac script',name:'LM Heavyweight Raw Edge Shorts',short:'Raw Edge Shorts',kind:'Bottoms',price:75,color:'Flower gray',gsm:'420 gsm',fit:'Loose',sizes:SZ5,v:seq(53021202055384,32768,5),
 text:'Heavyweight fleece shorts with a drawstring waist, side pockets and a raw-edge hem.',
 cm:{Length:[62,63.5,65,66.5,68],Waist:[32,34,36,38,40],Hip:[56,58,60,62,64]}}];
