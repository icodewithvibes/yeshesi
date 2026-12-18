// Use exactly the same offline build as Music → Save game with music.
// No directory outside drive/ and no local browsing data are scanned.
const fs=require('node:fs/promises')
const path=require('node:path')
const root=path.join(__dirname,'..')
async function build(){
 const {collectFiles,gamePath,makeEdition}=await import('../drive/edition.js')
 const catalog=path.join(root,'drive','edition.json')
 const files=['index.html',...(await fs.readdir(path.join(root,'drive'))).map(f=>'drive/'+f).filter(gamePath).sort()]
 const [dest,backup]=process.argv.slice(2)
 if(dest==='--catalog'){
  await fs.writeFile(catalog,JSON.stringify(files,null,1)+'\n')
  console.log('Indexed',files.length,'game files')
  return
 }
 if(JSON.stringify(files)!==JSON.stringify(JSON.parse(await fs.readFile(catalog,'utf8'))))
  throw Error('Runtime files changed. Run node tools/package.cjs --catalog.')
 const output=path.resolve(dest||path.join(root,'YesHesi.html'))
 if(!/\.html?$/i.test(output)||output===path.join(root,'index.html'))throw Error('Choose a separate HTML output file')
 const load=async file=>new Blob([await fs.readFile(path.join(root,file))])
 let music
 if(backup){
  const {readBackup}=await import('../drive/music-backup.js')
  const rel=path.relative(root,output)
  if(!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel))throw Error('Keep your private copy outside the project')
  music=new Blob([await fs.readFile(backup)])
  const rows=await readBackup(music)
  console.log('Packing',rows.length,'local tracks')
 }
 const result=await makeEdition(await collectFiles(files,load),music)
 await fs.writeFile(output,result.stream())
 console.log(output,result.size,'bytes')
}
build().catch(error=>{console.error(error.message);process.exitCode=1})
