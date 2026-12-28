'use client'
import {useEffect,useState} from 'react'
import {topics,seeds} from './seeds'
type Item={url:string,title:string,topic:string,project?:string,creator:string,published:string,extra?:Record<string,string>,saved?:boolean,hidden?:boolean}
type Data={name:string,items:Item[],catalog:Item[],sources:{name:string,error:string,synced:string}[],interests?:string[],following?:string[]}
const fields=(f:HTMLFormElement)=>Object.fromEntries(new FormData(f)) as Record<string,string>
export default function Home(){
 const [data,set]=useState<Data|null>(null),[error,warn]=useState(''),[view,show]=useState('For you'),[query,search]=useState(''),[topic,filter]=useState('')
 async function api(path:string,body?:unknown){
   const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json','X-Study':'1'},body:JSON.stringify(body)}:{cache:'no-store'})
   if(r.status===401&&path==='library'){set(null);return}
   const result=await r.json()
   if(!r.ok)throw Error(typeof result.detail==='string'?result.detail:'Check the input fields')
   return result
 }
 async function refresh(){set(await api('library')||null)}
 async function act(path:string,body:unknown={}){
   warn('')
   try{await api(path,body);await refresh();return true}catch(e){warn(String(e));return false}
 }
 useEffect(()=>{refresh().catch(e=>warn(String(e)))},[])
 const message=<p role="alert">{error}</p>
 if(!data)return <main><h1>Study Media</h1><p>A personal reading feed for computing, AI and game technology.</p>{message}
 <form onSubmit={e=>{e.preventDefault();const button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;act('auth/'+button.value,fields(e.currentTarget))}}>
 <label>Username<input name="name" required pattern="[a-z0-9_]{3,32}" placeholder="3–32 lowercase letters, digits or underscores"/></label>
 <label>Password<input name="password" type="password" minLength={10} required placeholder="At least 10 characters"/></label>
 <footer><button className="primary" value="login">Sign in</button><button value="register">Create account</button></footer></form></main>
 const {items,interests=[],following=[]}=data
 const urls=new Set(items.map(i=>i.url))
 const all=[...items,...data.catalog.filter(i=>!urls.has(i.url))]
 const update=(i:Item,patch:Partial<Item>)=>act('item',{...i,...patch})
 const toggle=(list:string[],s:string)=>list.includes(s)?list.filter(x=>x!==s):[...list,s]
 const results=all.filter(i=>(view==='Hidden'?i.hidden:!i.hidden)&&(view!=='Saved'||i.saved)&&(view!=='Review'?i.topic!=='Review'||view==='Hidden':i.topic==='Review')&&(!topic||topic===i.topic)&&[i.title,i.project,i.url,i.creator].join(' ').toLowerCase().includes(query.toLowerCase()))
 const score=(i:Item)=>Number(interests.includes(i.topic))
 results.sort((a,b)=>score(b)-score(a))
 return <main><header><strong>◩ Study Media · {data.name}</strong><button onClick={()=>act('logout')}>Sign out</button></header>
 {message}
 <details><summary>Library & interests</summary>
 <section>{topics.map(t=><button key={t} aria-pressed={interests.includes(t)} onClick={()=>act('settings',{interests:toggle(interests,t),following})}>{t}</button>)}</section>
 <section><button onClick={()=>act('import',{items:seeds})}>Load starter links</button>
 <a download="study.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({items,interests,following}))}>Export library</a>
 <label>Import JSON<input type="file" accept=".json" onChange={async e=>{try{const f=e.target.files?.[0];if(f)await act('import',JSON.parse(await f.text()))}catch{warn('Invalid JSON')}}}/></label></section>
 {data.sources.map(s=><p key={s.name}>{s.name} · {s.error||s.synced}</p>)}</details>
 <details><summary>Add link</summary><form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const input=fields(form);if(await act('import',{items:[input]}))form.reset()}}>
 <input required name="title" placeholder="Title"/><input required type="url" name="url" placeholder="https://…"/>
 <select name="topic">{topics.map(t=><option key={t}>{t}</option>)}</select><input name="project" placeholder="Project"/><button>Add to feed</button></form></details>
 <h1>{view}</h1>
 <nav>{['For you','Saved','Review','Hidden'].map(t=><button key={t} aria-pressed={view===t} onClick={()=>show(t)}>{t}</button>)}</nav>
 <section><input type="search" placeholder="Search your feed" onChange={e=>search(e.target.value)}/><select aria-label="Topic" onChange={e=>filter(e.target.value)}><option value="">All topics</option>{topics.map(t=><option key={t}>{t}</option>)}</select></section>
 {!results.length&&<p>No matching links. Add a link or load starter links under Library & interests.</p>}
 {results.map(i=><article key={i.url}>
 <small>{i.topic} / {i.creator} · {new Date(i.published).toLocaleDateString()}</small>
 <h2>{i.title}</h2><strong>{i.project}</strong>
 <details><summary>Why this link?</summary>{score(i)?'Selected interest':'Available in your feed'}</details>
 <details><summary>Edit details</summary><form onSubmit={e=>{e.preventDefault();const {title,topic,project}=fields(e.currentTarget);update(i,{title,topic,project})}}>
 <input required name="title" defaultValue={i.title}/><select name="topic" defaultValue={i.topic}>{[...topics,'Review'].map(t=><option key={t}>{t}</option>)}</select>
 <input name="project" placeholder="Project" defaultValue={i.project}/><button>Update</button></form></details>
 <footer><a target="_blank" rel="noreferrer" href={i.url}>Open original ↗</a>
 <button onClick={()=>update(i,{saved:!i.saved})}>{i.saved?'Unsave':'Save'}</button>
 <button onClick={()=>update(i,{hidden:!i.hidden})}>{i.hidden?'Restore':'Hide'}</button></footer>
 </article>)}</main>
}
