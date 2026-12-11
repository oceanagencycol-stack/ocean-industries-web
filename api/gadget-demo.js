import { capabilities, handleAction, makePdf } from '../lib/gadget-public.js'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(req.method==='GET'){
  const doc=req.query?.document,lang=req.query?.lang||'es'
  if(doc===undefined)return res.status(200).json(capabilities(process.env))
  if(!['quote','meeting'].includes(doc)||!['es','en','zh'].includes(lang))return res.status(422).json({ok:false,error:'document'})
  const pdf=makePdf(doc,lang)
  res.setHeader('Content-Type','application/pdf')
  res.setHeader('Content-Disposition','attachment; filename="OCEAN-DEMO-'+doc+'.pdf"')
  res.setHeader('Content-Length',String(pdf.length))
  return res.status(200).send(pdf)
 }
 const body=req.body
 const size=Buffer.byteLength(typeof body==='string'?body:JSON.stringify(body??null))
 // Vercel overwrites x-forwarded-for for requests to its edge.
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'').split(',')[0].trim()
 const out=await handleAction({method:req.method,headers:req.headers,body,size,ip},process.env)
 return res.status(out.status).json(out.json)
}
