const topics = ['AI research','Machine learning','Computer science','Systems','Gaming tech','Hackathons','AI news']
const seeds = [
  ['Serve language models with vLLM','https://docs.vllm.ai/',3,'InferenceForge'],
  ['Train agents in Unity ML-Agents','https://github.com/Unity-Technologies/ml-agents',4,'GameMind'],
  ['Explore the Raft consensus algorithm','https://raft.github.io/',2,'MiniDynamo'],
  ['Track objects across video frames','https://docs.ultralytics.com/modes/track/',1,'Volley AI'],
  ['Browse student hackathons','https://mlh.io/',5,''],
  ['Discover daily research papers','https://huggingface.co/papers',0,''],
  ['Read Google DeepMind announcements','https://deepmind.google/blog/',6,'']
].map(([title,url,i,project])=>({title,url,topic:topics[i],project}))
const $ = selector => document.querySelector(selector)
const state = JSON.parse(localStorage.getItem('study-v1')) ?? {
  interests:topics.slice(0,4), items:seeds
}
let view = 'For you'
function update(){
  localStorage.setItem('study-v1',JSON.stringify(state))
  render()
}
function element(parent,tag,label,action){
  const node=document.createElement(tag)
  node.textContent=label
  if(action) node.onclick=action
  parent.append(node)
  return node
}
for(const topic of topics){
  for(const select of document.querySelectorAll('select')) select.add(new Option(topic,topic))
  const label=element($('#prefs'),'label',topic)
  const box=element(label,'input','')
  box.type='checkbox'
  box.checked=state.interests.includes(topic)
  box.onchange=()=>{
    state.interests=state.interests.filter(t=>t!==topic)
    if(box.checked) state.interests.push(topic)
    update()
  }
}
function preferred(item){return state.interests.includes(item.topic)}
function render(){
  $('nav').replaceChildren()
  for(const tab of ['For you','Saved','Hidden']){
    const button=element($('nav'),'button',tab,()=>{view=tab;render()})
    button.setAttribute('aria-pressed',String(view===tab))
  }
  const feed=$('main')
  feed.replaceChildren()
  const topic=$('#filter').value
  const query=$('#query').value.toLowerCase().trim()
  const matches=state.items.filter(item=>{
    if(view==='Hidden'?!item.hidden:item.hidden || (view==='Saved'&&!item.saved)) return false
    return (!topic || topic===item.topic) &&
      [item.title,item.url,item.topic,item.project].join(' ').toLowerCase().includes(query)
  })
  matches.sort((a,b)=>Number(preferred(b))-Number(preferred(a)))
  if(!matches.length) element(feed,'p','No links here. Try another view or clear your filters.')
  for(const item of matches){
    const card=element(feed,'article','')
    card.style.setProperty('--accent',['#8276bd','#eba176','#d7b441','#5ea693','#818cd6','#ec8974','#92bb55'][topics.indexOf(item.topic)])
    element(card,'small',item.topic+'  /  '+new URL(item.url).hostname)
    element(card,'h2',item.title)
    if(item.project) element(card,'strong',item.project)
    const info=element(card,'details','')
    element(info,'summary','Why am I seeing this?')
    element(info,'p',(preferred(item)?'Matches a selected interest. ':'Outside your preferred topics. ')+
      'Preferred topics appear first, then newer additions within each group.')
    const actions=element(card,'footer','')
    const link=element(actions,'a','Open original ↗')
    link.href=item.url
    link.target='_blank'
    link.rel='noopener noreferrer'
    element(actions,'button',item.saved?'Unsave':'Save',()=>{item.saved=!item.saved;update()})
    element(actions,'button',item.hidden?'Restore':'Hide',()=>{item.hidden=!item.hidden;update()})
  }
}
$('#query').oninput=render
$('#filter').onchange=render
$('#add').onclick=()=>{$('output').value='';$('dialog').showModal()}
$('#cancel').onclick=()=>$('dialog').close()
function canonical(raw){
  const url=new URL(raw)
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password) throw Error()
  for(const key of [...url.searchParams.keys()]) if(/^utm_|^fbclid$/i.test(key)) url.searchParams.delete(key)
  return url.href
}
$('form').onsubmit=event=>{
  event.preventDefault()
  const item=Object.fromEntries(new FormData(event.target))
  try {item.url=canonical(item.url)}
  catch {return $('output').value='Enter an HTTP or HTTPS link without credentials.'}
  if(state.items.some(i=>i.url===item.url)) return $('output').value='Already in your library.'
  state.items.unshift(item)
  view='For you'
  $('#query').value=$('#filter').value=''
  event.target.reset()
  $('dialog').close()
  update()
}
render()
const backup=element($('header'),'button','Export for migration',()=>{
  const a=document.createElement('a')
  a.download='study-v1.json'
  a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(state))
  a.click()
})
