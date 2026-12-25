window.__ModuleLoader__.load({
  id: '@local/dsh-data-space',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    // DSH_LINKS_BEGIN
const linkId='data-space'
const linkNames={'data-space':'资料空间','translate-excel':'翻译与词汇','code-atlas':'代码全貌解读','side-chat':'侧边聊天','video-to-text':'视频转文字','school-mail':'同济邮箱','github-workbench':'GitHub 工作台','project-memory':'记忆与隐私'}
const linkActions={'data-space':'选择空间保存资料','translate-excel':'翻译正文、字幕与复习生词','code-atlas':'本地阅读代码与调用关系','side-chat':'在当前对话打开讨论草稿','video-to-text':'转写、字幕与课程笔记','school-mail':'收件箱、待办与日程','github-workbench':'仓库、分支与文件','project-memory':'检查共享范围与恢复状态'}
let linkHub
function makeLinkHub(){
  const plugins=new Map(),listeners=new Set()
  let packet,timer,dialog
  function broadcast(){for(const fn of listeners)fn()}
  function clear(){clearTimeout(timer);packet=null;broadcast()}
  function navigate(id){
    const go=plugins.get(id)
    if(!go)throw Error('请先安装并启用'+linkNames[id])
    go()
  }
  function send(source,target,item){
    if(packet?.busy)throw Error('正在接收上一份资料，请稍后再试')
    if(!plugins.has(target))throw Error('请先安装并启用'+linkNames[target])
    if(!item||!item.name||(!item.file&&!item.text?.trim()&&!item.files?.length))throw Error('没有可转交的内容')
    const bytes=item.file?.size??new Blob([item.text||JSON.stringify(item.files)]).size
    if(bytes>12*1024*1024)throw Error('一次最多转交 12 MB，请缩小范围')
    if(!window.confirm([linkNames[source]+' → '+linkNames[target],item.name+' · '+Math.ceil(bytes/1024)+' KB',item.text?.slice(0,180)||'',packet?'将替换尚未接收的内容。':'','仅在当前窗口暂存 2 分钟，目标页确认后才会使用。继续？'].filter(Boolean).join('\n')))return false
    clear()
    packet={source,target,item,until:Date.now()+120000}
    timer=setTimeout(clear,120000)
    broadcast()
    try{navigate(target)}catch(e){clear();throw e}
    return true
  }
  function palette(){
    if(dialog?.open){dialog.close();return}
    const node=(tag,text,css)=>{const el=document.createElement(tag);if(text)el.textContent=text;el.style.cssText=css||'';return el}
    dialog=node('dialog','','margin:auto;width:min(500px,92vw);box-sizing:border-box;overflow:auto;max-height:80vh;border:1px solid var(--dsw-alias-border-l1,#8885);border-radius:17px;padding:18px;background:var(--dsw-alias-bg-base,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 18px 64px #0003;font:14px/1.5 system-ui')
    dialog.setAttribute('aria-label','插件工作台')
    const box=dialog
    const pending=node('div')
    function renderPending(){
      pending.replaceChildren()
      const p=packet
      if(!p)return
      const line=node('div','待接收 · '+linkNames[p.target]+' · '+p.item.name.slice(0,72),'margin:8px 0;font-size:13px;overflow-wrap:anywhere')
      const resume=node('button','打开目标页','background:transparent;border:0;cursor:pointer;color:inherit')
      resume.onclick=()=>{box.close();if(packet===p)navigate(p.target)}
      const discard=node('button','丢弃','background:transparent;border:0;cursor:pointer;color:inherit')
      discard.onclick=()=>{if(packet===p&&!p.busy)clear()}
      line.append(resume,discard);pending.append(line)
    }
    listeners.add(renderPending)
    renderPending()
    box.onclose=()=>{listeners.delete(renderPending);box.remove()}
    const header=node('div','','display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px')
    const close=node('button','×','cursor:pointer;color:inherit;background:transparent;border:0;font-size:20px;line-height:1;border-radius:7px;width:28px;height:28px')
    close.setAttribute('aria-label','关闭')
    close.onclick=()=>box.close()
    header.append(node('strong','插件工作台','font-size:17px;font-weight:600'),close)
    const input=node('input','','box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,#8886);border-radius:9px;background:var(--dsw-alias-bg-layer-1,transparent);color:inherit;font:inherit')
    input.placeholder='搜索插件或操作'
    input.setAttribute('aria-label',input.placeholder)
    const list=node('div','','margin:12px -4px 0;max-height:52vh;overflow:auto;padding:2px 4px')
    const icons={
      'data-space':'M3 6h7l2 2h9v12H3z M3 11h18',
      'video-to-text':'M4 4h16v16H4z M10 8l6 4-6 4z',
      'code-atlas':'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16',
      'project-memory':'M4 7l8-4 8 4-8 4z M4 12l8 4 8-4 M4 17l8 4 8-4',
      'side-chat':'M4 4h16v13h-9l-6 4v-4H4z M8 9h8 M8 13h5',
      'school-mail':'M3 5h18v14H3z M3 6l9 7 9-7',
      'github-workbench':'M6 8v8 M6 16c0-6 12-2 12-8 M3.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M15.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0 M3.5 18.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
      'translate-excel':'M3 6h12 M9 3v3 M6 9l6 7 M13 6Q11 14 3 17 M13 21l4-11 4 11 M15 17h4'
    }
    let current
    function choose(button){
      if(current){current.style.background='transparent';current.lastChild.style.opacity='0'}
      current=button
      if(button){button.style.background='var(--dsw-alias-bg-layer-2,#8882)';button.lastChild.style.opacity='.7'}
    }
    function render(){
      list.replaceChildren()
      for(const [id,name] of Object.entries(linkNames)){
        const active=plugins.has(id)
        if(!(id+name+linkActions[id]).toLowerCase().includes(input.value.trim().toLowerCase()))continue
        const b=node('button','','display:flex;align-items:center;text-align:left;gap:12px;width:100%;padding:9px 12px;border:0;border-radius:9px;background:transparent;color:inherit;cursor:pointer;font:inherit')
        const template=document.createElement('template')
        template.innerHTML='<svg></svg>'
        const svg=template.content.firstChild
        for(const [key,value] of Object.entries({width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true}))svg.setAttribute(key,value)
        const path=document.createElementNS(svg.namespaceURI,'path')
        path.setAttribute('d',icons[id]);svg.append(path)
        const copy=node('span','','flex:1;display:flex;gap:2px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between')
        copy.append(node('span',name,'font-weight:500'),node('span',active?linkActions[id]:'未启用','font-size:12px;color:var(--dsw-alias-label-secondary)'))
        const arrow=node('span','↵','opacity:0')
        arrow.setAttribute('aria-hidden','true')
        b.append(svg,copy,arrow)
        b.disabled=!active
        if(!active){b.style.opacity='.45';b.style.cursor='default'}
        else b.onmouseenter=b.onfocus=()=>choose(b)
        b.onclick=()=>{box.close();try{navigate(id)}catch(e){window.alert(e.message)}}
        list.append(b)
      }
      choose(list.querySelector('button:enabled'))
      if(!list.childElementCount)list.append(node('p','没有匹配的操作','text-align:center;padding:18px;color:var(--dsw-alias-label-secondary)'))
    }
    input.oninput=render
    input.onkeydown=e=>{
      if(e.isComposing)return
      if(e.key==='Enter'){e.preventDefault();current?.click();return}
      if(!['ArrowUp','ArrowDown'].includes(e.key))return
      const items=Array.from(list.querySelectorAll('button:enabled'))
      if(!items.length)return
      e.preventDefault()
      choose(items[(items.indexOf(current)+(e.key==='ArrowUp'?-1:1)+items.length)%items.length])
      current.scrollIntoView({block:'nearest'})
    }
    render()
    box.append(header,input,pending,list,node('small','↑ ↓ 选择　↵ 打开　Esc 关闭','display:block;color:var(--dsw-alias-label-secondary);border-top:1px solid var(--dsw-alias-border-l1);margin-top:10px;padding-top:10px;font-size:12px'))
    const host=document.querySelector('[data-dsh-workbench]')
    if(!host){listeners.delete(renderPending);return}
    host.append(box);box.showModal();input.focus()
  }
  const keyboard=e=>{
    if(e.defaultPrevented||e.repeat||e.isComposing||!(e.metaKey||e.ctrlKey)||!e.shiftKey||e.altKey||e.code!=='KeyK')return
    e.preventDefault();palette()
  }
  return {plugins,listeners,palette,send,clear,peek(id){return packet?.target===id&&packet.until>Date.now()?packet:null},
    register(id,go){
      if(!plugins.size)window.addEventListener('keydown',keyboard)
      plugins.set(id,go);broadcast()
      return ()=>{
        if(plugins.get(id)!==go)return
        plugins.delete(id)
        if(packet?.target===id||packet?.source===id)clear()
        if(!plugins.size){window.removeEventListener('keydown',keyboard);dialog?.close()}
        broadcast()
      }
    }}
}
function registerLinks(ctx){
  if(typeof window==='undefined'||typeof window.addEventListener!=='function'||typeof document==='undefined')return
  linkHub=window[Symbol.for('dsh.local.link.v1')]??=makeLinkHub()
  ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id:'workbench-'+linkId,order:190},()=>h('div',{'data-dsh-workbench':linkId,style:{display:'contents'}})))
  ctx.effect(()=>linkHub.register(linkId,()=>{
    const layout=ctx.get?.('layout')||ctx.layout
    if(!layout?.selectPanel)throw Error('当前 DSH 不支持切换面板，请通过左栏打开')
    layout.selectPanel(linkId==='side-chat'?null:linkId==='code-atlas'?'code-atlas-0b9e4e01':linkId)
    if(linkId==='side-chat'){
      const right=ctx.get?.('sidebarRight')
      if(right?.openTab)setTimeout(()=>right.openTab('side-chat'),160)
      else window.alert('请在当前主对话的右侧边栏打开「侧边聊天」。')
    }
  }),'插件工作台')
}
const linkStyle={border:'1px solid var(--dsw-alias-border-l1,#8885)',background:'transparent',borderRadius:7,padding:'5px 9px',color:'inherit',font:'inherit',fontSize:12,cursor:'pointer',margin:2}
function linkOut(target,label,read){
  if(!linkHub?.plugins.has(target))return null
  return h('button',{type:'button',style:linkStyle,onClick:async e=>{
    const b=e.currentTarget;b.disabled=true
    try{linkHub.send(linkId,target,await read())}catch(err){window.alert(err.message)}finally{b.disabled=false}
  }},label)
}
function LinkInbox({accept,caption,disabled}){
  const [,tick]=React.useState(0)
  const refresh=()=>tick(x=>x+1)
  const [error,note]=React.useState(''),[busy,setBusy]=React.useState(false)
  React.useEffect(()=>{if(!linkHub)return;linkHub.listeners.add(refresh);refresh();return ()=>linkHub.listeners.delete(refresh)},[])
  const p=linkHub?.peek(linkId)
  React.useEffect(()=>{note('')},[p])
  if(!p)return null
  return h('section',{'aria-label':'待接收资料',style:{flexShrink:0,padding:'8px 12px',fontSize:13,overflowWrap:'anywhere',borderBottom:'1px solid var(--dsw-alias-border-l1,#8885)'}},
    h('strong',null,'来自'+linkNames[p.source]+' · '),p.item.name.slice(0,96),
    h('button',{type:'button',style:linkStyle,disabled:disabled||busy,onClick:async()=>{
      if(linkHub.peek(linkId)!==p||p.busy)return
      p.busy=true;setBusy(true);note('')
      try{await accept(p.item);if(linkHub.peek(linkId)===p)linkHub.clear()}
      catch(e){note(e.message)}finally{setBusy(false);p.busy=false}
    }},caption),h('button',{type:'button',disabled:busy,style:linkStyle,onClick:()=>{if(linkHub.peek(linkId)===p)linkHub.clear()}},'丢弃'),
    error?h('div',{role:'alert'},error):null)
}
// DSH_LINKS_END
function ResourcePanel(){
  const [data,show]=React.useState(null),[note,tell]=React.useState(''),[busy,wait]=React.useState(false)
  const [options,edit]=React.useState({})
  async function request(body){
    wait(true)
    try{
      const result=await (await fetch('/api/plugin-check/dsh-data-space?manage=1',{cache:'no-store',...(body?{method:'POST',headers:{'content-type':'application/json','x-dsh-local':'1'},body:JSON.stringify(body)}:{})})).json()
      if(!result.ok)throw Error(result.message)
      show(result);edit(result.settings);tell(result.message||'')
    }catch(e){tell(e.message)}finally{wait(false)}
  }
  const button=(text,body)=>h('button',{type:'button',disabled:busy,style:{cursor:'pointer',border:'1px solid var(--dsw-alias-border-l1)',background:'transparent',color:'inherit',borderRadius:7,padding:'5px 9px',margin:3},onClick:()=>request(body)},text)
  const line=(title,r)=>h('p',null,title+' · 输入 '+r.input+' / 输出 '+r.output+' / 估算 '+r.estimated+' · 缓存 '+r.hits+' 次')
  const numeric=(k,label)=>h('label',{key:k,style:{display:'flex',justifyContent:'space-between',marginBlock:6}},label,h('input',{style:{width:100},type:'number',min:0,value:options[k]??0,onChange:e=>edit({...options,[k]:Number(e.target.value)})}))
  const toggle=(k,label)=>h('label',{style:{display:'block'}},h('input',{type:'checkbox',checked:!!options[k],onChange:e=>edit({...options,[k]:e.target.checked})}),label)
  const model=['dsh-code-atlas','dsh-school-mail','dsh-translate-excel','dsh-video-to-text'].includes('dsh-data-space')
  return h('details',{onToggle:e=>{if(e.target.open&&!data)request()},style:{fontSize:13,marginBlock:12}},
    h('summary',{style:{cursor:'pointer',fontWeight:600}},'用量与本机备份'),
    h('div',{role:'status'},busy?'处理中…':note),
    data?h('div',null,
      h('p',null,'DSH 进程内存 '+data.rss+' MB'+(model||'dsh-data-space'==='dsh-data-space'?' · 软上限 '+data.memory.mb+' MB':'')),
      model?h('div',null,h('strong',null,'AI 用量 · tokens / UTC'),
        data.broken?h('div',{role:'alert'},'用量记录损坏，已暂停新调用'):null,
        line('今日',data.today),line('本月',data.month),
        data.last?h('p',null,'上次预计输入 '+data.last.input+' · 输出上限 '+data.last.max+(data.last.blocked?' · 预算不足':' · 合计 '+data.last.spent)):null,
        h('small',null,'预算按预计输入和最大输出预留。未报告用量时按字符估算。0 表示不限。'),
        numeric('task','单次任务'),numeric('day','每天'),numeric('month','每月'),
        toggle('economy','低成本模式 · 每次输出最多 2048'),
        toggle('cache','本机内存复用相同请求 · 最长 5 分钟')):null,
      model||'dsh-data-space'==='dsh-data-space'?numeric('memory','内存软上限 MB · 0 自动'):null,
      'dsh-data-space'==='dsh-video-to-text'?h('small',null,'设为 1024 MB 或更低启用单任务、单线程模式。'):null,
      model||'dsh-data-space'==='dsh-data-space'?button('保存设置',{action:'settings',settings:options}):null,button('刷新'),
      data.backups?h('div',null,h('p',null,'每天自动备份 · 保留最近 7 份'),button('立即备份',{action:'backup'}),
        data.backups.map(id=>h('div',{key:id},new Date(Number(id.slice(0,13))).toLocaleString(),button('校验',{action:'verify',id})))):h('small',null,'不备份 GitHub 账号凭据或仓库源码。')):null)
}
function EnvironmentCheck() {
      const dialog = React.useRef(null)
      const [report,setReport] = React.useState(null)
      const [busy,setBusy] = React.useState(false)
      const zh = typeof document === 'undefined' || (document.documentElement.lang || navigator.language || 'zh').startsWith('zh')
      const tr = (a,b) => zh ? a : b
      const title = tr('环境检查','Environment check')
      const labels = {
        storage:tr('DSH 数据目录可写','Writable DSH home'), model:tr('模型服务接口','Model service'),
        sessions:tr('对话服务','Session service'),credentials:tr('凭据服务','Credential service'),
        platform:tr('自动安装平台支持','Runtime platform support'),engine:tr('记忆引擎','Memory engine'),
        video:tr('解码和 OCR','Video decoding and OCR'),speech:tr('语音模块路径','Speech module path'),
        template:tr('Excel 模板','Excel template'),
      }
      const fixes = {
        storage:tr('检查 DSH 数据目录的写入权限。','Check write access to DSH home.'),
        model:tr('在 DSH 设置中启用模型服务。','Enable model services in DSH.'),
        sessions:tr('重新打开主对话。','Reopen the main conversation.'),
        credentials:tr('请在桌面版启用凭据服务。','Enable the desktop credential service.'),
        reveal:tr('请使用系统文件管理器手动打开路径。','Open the path in a file manager.'),
        git:tr('安装 Git 并重启 DSH。没有 Git 时可用 tar 下载源码快照。','Install Git and restart DSH. With tar, a source snapshot is still available.'),
        tar:tr('安装 tar 以使用归档下载。Git 克隆仍可单独使用。','Install tar for archive downloads. Git can clone independently.'),
        platform:tr('请使用支持的系统和处理器。','Use a supported OS and processor.'),
        engine:tr('检查独立引擎是否已启用且为 0.8.9，或重新安装内置版。','Check standalone engine 0.8.9 or reinstall the bundled version.'),
        video:tr('等待自检结束。若失败，在视频页重试安装。','Wait for validation, then retry on the video page if needed.'),
        speech:tr('检查 DSH 安装包中的 sherpa-onnx-node。','Check sherpa-onnx-node in the DSH installation.'),
        template:tr('重新安装插件，已有词汇表请保留。','Reinstall the plugin and keep existing workbooks.'),
      }
      async function check(){
        setBusy(true)
        try {
          const r=await fetch('/api/plugin-check/dsh-data-space',{cache:'no-store',signal:AbortSignal.timeout(7000)})
          if (!r.ok) throw Error()
          const data=await r.json()
          if (!Array.isArray(data.checks)) throw Error()
          setReport(data)
        }catch{setReport(false)}finally{setBusy(false)}
      }
      const btn={display:'inline-flex',alignItems:'center',justifyContent:'center',gap:6,padding:'6px 10px',border:'1px solid var(--dsw-alias-border-l1)',borderRadius:8,background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)',font:'inherit',fontSize:13,cursor:'pointer'}
      const muted={color:'var(--dsw-alias-label-secondary)',fontSize:12,lineHeight:1.65,overflowWrap:'anywhere'}
      return h(React.Fragment,null,
        h('span',{className:'panel-utils'},linkHub?h('button',{type:'button',title:'插件工作台','aria-label':'插件工作台',onClick:()=>linkHub.palette(),style:{...btn,padding:6,width:30,height:30,border:0,color:muted.color}},h('svg',{width:17,height:17,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.5,'aria-hidden':true},...[2,11].flatMap(x=>[2,11].map(y=>h('rect',{key:x+'-'+y,x,y,width:6,height:6,rx:1.5}))))):null,
        h('button',{type:'button',title,'aria-label':title,'aria-haspopup':'dialog',style:{...btn,width:30,height:30,padding:0,flex:'none',border:0,color:muted.color},onClick:()=>{dialog.current.showModal();void check()}},
          h('svg',{width:17,height:17,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round','aria-hidden':true},h('circle',{cx:12,cy:12,r:9}),h('path',{d:'M12 11v5M12 7.5v.2'}))),
        ),
    h('dialog',{ref:dialog,'aria-label':title,className:'panel-health',style:{background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)',margin:'auto',width:'min(390px,92vw)',maxHeight:'85vh',padding:22,borderRadius:16,border:'1px solid var(--dsw-alias-border-l1)',boxShadow:'0 12px 48px color-mix(in srgb,var(--dsw-alias-label-primary) 13%,transparent)',textAlign:'left',fontSize:14,lineHeight:1.6,overflow:'auto',whiteSpace:'normal'}},
          h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between'}},h('strong',{style:{fontSize:17}},title),h('button',{type:'button',style:btn,onClick:()=>dialog.current.close()},tr('关闭','Close'))),
          h('div',{'aria-live':'polite',style:{margin:'12px 0'}},busy?tr('检查中…','Checking…'):report===false?tr('无法读取状态，请重启 DSH 后重试。','Restart DSH and try again.'):report?h(React.Fragment,null,
            h('p',{style:{...muted,marginBottom:14}},report.id+' '+report.version+' · '+report.system+' '+report.arch+' · Node '+report.node),
            report.checks.map(item=>h('div',{key:item.label,style:{borderTop:'1px solid var(--dsw-alias-border-l1)',padding:'10px 0'}},
              h('div',{style:{display:'flex',justifyContent:'space-between',gap:12}},labels[item.label]||item.label,h('span',{style:{color:item.ok?'var(--dsw-alias-state-success-primary)':'var(--dsw-alias-state-warn-primary)'}},item.ok?tr('通过','OK'):tr('待处理','Check'))),
              !item.ok?h('div',{style:muted},fixes[item.help]):null)),
            h('p',{style:muted},tr('仅检查本机组件与路径。账号、模型调用和网络连接未测试。','Local components and paths only. Accounts, inference and network access are untested.'))):null),
          h(ResourcePanel),h('button',{type:'button',disabled:busy,onClick:check,style:btn},tr('重新检查','Check again'))))
    }
    const { useEffect, useRef, useState } = React

    const NS = 'dataSpace'
    const API = '/api/data-space'
    const PANEL_ID = 'data-space'
    const SELECTED_KEY = 'dsh-data-space:selected-space'
    const MAX_PICKER_FILES = 50
    const MAX_PICKER_TOTAL_BYTES = 128 * 1024 * 1024
    // Older versions kept the selected space in browser storage. It is only
    // transient UI state, so keep it in memory and clear the legacy key.
    try { window.localStorage.removeItem(SELECTED_KEY) } catch { /* storage unavailable */ }

    const STRINGS = {
      zh: {
        nav: '资料空间',
        commandLabel: '从资料空间选择',
        commandDescription: '把资料空间里的文件加入当前对话草稿',
        title: '资料空间',
        lead: '整理对话生成的文件，也可以新建空间上传资料。',
        sortHint: '按修改时间 · 最新在前',
        refresh: '刷新',
        spacesTitle: '空间',
        newSpace: '新建空间',
        generatedName: 'DSH 生成',
        generatedTag: '自动收录',
        userTag: '自建空间',
        noSpaces: '还没有自建空间。新建一个空间，用来上传和整理资料。',
        loading: '正在加载…',
        loadFailed: '加载失败。请确认 DSH 正在运行，然后重试。',
        retry: '重试',
        searchPlaceholder: '搜索文件名或路径',
        upload: '上传资料',
        uploading: '正在上传…',
        uploadingFile: '正在上传 {name}（{current}/{total}）…',
        rename: '重命名',
        deleteSpace: '删除空间',
        generatedNotice: '自动记录对话中的产物和工作区新文件，原文件保留在原位置。',
        generatedEmptyTitle: '还没有收录到生成文件',
        generatedEmptyBody: '让 DSH 写一个文件、修改已有文件，或交付一份资料；新的文件会自动出现在这里。',
        spaceEmptyTitle: '这个空间还是空的',
        spaceEmptyBody: '上传一些资料，或在聊天框点 + 选择「从资料空间选择」。',
        backfillRunning: '正在收录已有会话中的文件… {processed} / {total}',
        backfillFailed: '部分旧会话的文件没有收录成功，详情已写入 DSH 日志。',
        copyPath: '复制路径',
        reveal: '在文件夹中显示',
        removeRecord: '移除记录',
        deleteFileCta: '删除资料',
        missing: '已移动或删除',
        modified: '修改于 {time}',
        sourceWrite: '写入',
        sourceEdit: '编辑',
        sourceApply: '补丁',
        sourcePresent: '交付',
        sourceWorkspace: '工作区变化',
        sourceChanges: '工作区改动',
        sourceWatch: '自动收录',
        sourceDsh: 'DSH 生成',
        noSearchResultsTitle: '没有匹配的资料',
        noSearchResultsBody: '换一个关键词，或清空搜索查看当前空间的全部资料。',
        clearSearch: '清空搜索',
        loadMore: '加载更多',
        loadingMore: '正在加载更多…',
        fileCount: '共 {count} 个文件',
        latestUpdate: '最近更新 {time}',
        dateFilterLabel: '日期筛选',
        dateAll: '全部日期',
        dateToday: '今天',
        date7d: '近 7 天',
        date30d: '近 30 天',
        dateFrom: '开始日期',
        dateTo: '结束日期',
        dateRangeInvalid: '开始日期不能晚于结束日期。',
        dateEmptyTitle: '这段时间没有资料',
        dateEmptyBody: '换一个日期范围，或点「全部日期」查看全部资料。',
        typeFilterLabel: '按文件类型筛选',
        typeAll: '全部',
        typeEmptyTitle: '没有这类资料',
        typeEmptyBody: '当前范围内没有这类文件。换一个类型，或点「全部」查看所有资料。',
        typeShowAll: '查看全部类型',
        filterEmptyTitle: '没有符合条件的资料',
        filterEmptyBody: '可以清空搜索，或调整文件类型、日期范围后再试。',
        group_pdf: 'PDF 文档',
        group_doc: '文档',
        group_sheet: '表格',
        group_slides: '演示文稿',
        group_image: '图片',
        group_archive: '压缩包',
        group_code: '代码',
        group_audio: '音频',
        group_video: '视频',
        group_other: '其他',
        groupCount: '{count} 个',
        newSpaceTitle: '新建空间',
        renameSpaceTitle: '重命名空间',
        spaceNameLabel: '空间名称',
        spaceNamePlaceholder: '例如：毕业论文资料、项目参考',
        nameRequired: '请输入空间名称。',
        cancel: '取消',
        createSpace: '创建空间',
        creating: '正在创建…',
        save: '保存',
        saving: '正在保存…',
        deleteSpaceTitle: '删除「{name}」？',
        deleteSpaceBody: '空间内的 {count} 个上传文件副本会移入回收站，可恢复到其他空间。DSH 生成的文件不受影响。',
        confirmDeleteSpace: '删除空间',
        deleting: '正在删除…',
        deleteFileTitle: '删除「{name}」？',
        deleteFileBody: '这份上传资料的副本会移入回收站，可恢复到指定空间。',
        confirmDeleteFile: '删除资料',
        removeRecordTitle: '移除这条记录？',
        removeRecordBody: '只会移除资料空间中的索引记录，不会删除原文件。移除后不会因历史回填或重启再次出现，直到这个文件被写入或修改。',
        confirmRemoveRecord: '移除记录',
        copied: '路径已复制。',
        copyFailed: '复制失败，请手动选择路径复制。',
        revealed: '已在文件管理器中定位。',
        revealFailed: '无法打开文件管理器，请复制路径手动定位。',
        removedRecord: '已移除记录。',
        deletedFile: '已删除资料。',
        spaceCreated: '已创建空间「{name}」。',
        spaceRenamed: '已重命名空间。',
        spaceDeleted: '已删除空间。',
        uploadedDone: '已上传 {count} 个文件。',
        uploadedSomeFailed: '已上传 {ok} 个文件，{failed} 个失败。',
        uploadFailed: '上传失败：{reason}',
        errNetwork: '无法与 DSH 通信，请确认 DSH 正在运行。',
        errGeneric: '操作失败，请稍后重试。',
        err_INVALID_SPACE_NAME: '请输入 1 到 40 个字符的空间名称。',
        err_SPACE_NAME_EXISTS: '已经有同名的空间了，请换一个名称。',
        err_SPACE_NOT_FOUND: '找不到这个空间，它可能已被删除。',
        err_SPACE_SYSTEM: '「DSH 生成」是系统空间，不能修改或上传资料。',
        err_FILE_NOT_FOUND: '找不到这个文件记录，它可能已被移除。',
        err_FILE_MISSING: '文件已不在原位置，可能已被移动或删除。',
        err_FILE_TOO_LARGE: '文件超过单文件上传上限。',
        err_UPLOAD_MISSING: '没有收到要上传的文件内容。',
        err_REVEAL_UNAVAILABLE: '当前环境无法打开文件管理器，请复制路径手动定位。',
        err_INVALID_REQUEST: '请求缺少必要的信息。',
        err_INTERNAL_ERROR: 'DSH 处理请求时出错，请稍后重试。',
        err_METHOD_NOT_ALLOWED: '当前操作不受支持。',
        err_INVALID_JSON: '请求格式不正确。',
        err_REQUEST_TOO_LARGE: '请求内容过大。',
        err_INVALID_DATE_RANGE: '日期范围无效，请检查开始日期和结束日期。',
        pickerTitle: '从资料空间选择',
        pickerSubtitle: '选择文件并添加到当前对话草稿，不会自动发送。',
        pickerSpacesLabel: '选择空间',
        pickerSearchPlaceholder: '搜索当前空间的资料',
        pickerEmpty: '这个空间里还没有资料。',
        pickerEmptyHint: '可以先去「资料空间」新建空间并上传文件。',
        pickerSelectAll: '全选当前列表',
        pickerClearSelection: '清空选择',
        pickerSelectedCount: '已选择 {count} 个文件',
        pickerAdd: '添加到聊天',
        pickerAdding: '正在加入对话…',
        pickerAdded: '已把 {count} 个文件加入当前对话草稿。',
        pickerAddFailed: '无法加入当前对话：输入框可能正在提交或已关闭，请重试。',
        pickerLoadFailed: '无法读取资料列表。',
        pickerTruncated: '当前显示最新 {shown} 个，共 {total} 个。可搜索更准确的文件名。',
        pickerLimit: '一次最多选择 {files} 个文件，合计不超过 {size}。请减少选择后再试。',
        pickerAddingFile: '正在加入 {current}/{total}：{name}',
        pickerSearchEmpty: '没有匹配的文件',
        pickerSearchEmptyBody: '换一个关键词，或清空搜索查看当前空间。',
        pickerFolder: '在文件夹中显示',
        pickerSelectFile: '选择 {name}',
        pickerRemoveFileNotBusy: '正在加入对话，请稍候。',
        close: '关闭',
        sessionUnavailable: '当前对话已关闭，请重新打开对话后再试。',
      },
      en: {
        nav: 'Data space',
        commandLabel: 'Choose from data space',
        commandDescription: 'Add files from your data space to the current chat draft',
        title: 'Data space',
        lead: 'Keep DSH-generated files and your own reference materials together, ready to bring into a chat.',
        sortHint: 'Newest first · by modification time',
        refresh: 'Refresh',
        spacesTitle: 'Spaces',
        newSpace: 'New space',
        generatedName: 'DSH generated',
        generatedTag: 'Auto-collected',
        userTag: 'Your space',
        noSpaces: 'No custom spaces yet. Create one to upload and organize files.',
        loading: 'Loading…',
        loadFailed: 'Could not load. Check that DSH is running and try again.',
        retry: 'Retry',
        searchPlaceholder: 'Search names or paths',
        upload: 'Upload files',
        uploading: 'Uploading…',
        uploadingFile: 'Uploading {name} ({current}/{total})…',
        rename: 'Rename',
        deleteSpace: 'Delete space',
        generatedNotice: 'Files written, edited or delivered by DSH appear here automatically, along with new workspace files detected while a chat turn runs. They stay in place; only their paths are indexed.',
        generatedEmptyTitle: 'No generated files yet',
        generatedEmptyBody: 'Ask DSH to write or edit a file, or deliver a document. New files will appear here automatically.',
        spaceEmptyTitle: 'This space is empty',
        spaceEmptyBody: 'Upload files here, or click + in the chat composer and choose “Choose from data space”.',
        backfillRunning: 'Indexing files from existing conversations… {processed} / {total}',
        backfillFailed: 'Some older conversations could not be indexed. Details are in the DSH log.',
        copyPath: 'Copy path',
        reveal: 'Show in folder',
        removeRecord: 'Remove record',
        deleteFileCta: 'Delete file',
        missing: 'Missing',
        modified: 'Modified {time}',
        sourceWrite: 'Written',
        sourceEdit: 'Edited',
        sourceApply: 'Patched',
        sourcePresent: 'Delivered',
        sourceWorkspace: 'Workspace change',
        sourceChanges: 'Workspace changes',
        sourceWatch: 'Auto-collected',
        sourceDsh: 'Generated by DSH',
        noSearchResultsTitle: 'No matching files',
        noSearchResultsBody: 'Try another query, or clear the search to see everything in this space.',
        clearSearch: 'Clear search',
        loadMore: 'Load more',
        loadingMore: 'Loading more…',
        fileCount: '{count} files',
        latestUpdate: 'Latest update {time}',
        dateFilterLabel: 'Date filter',
        dateAll: 'All dates',
        dateToday: 'Today',
        date7d: 'Last 7 days',
        date30d: 'Last 30 days',
        dateFrom: 'Start date',
        dateTo: 'End date',
        dateRangeInvalid: 'The start date cannot be after the end date.',
        dateEmptyTitle: 'No files in this date range',
        dateEmptyBody: 'Try another date range, or choose All dates to see everything.',
        typeFilterLabel: 'Filter by file type',
        typeAll: 'All',
        typeEmptyTitle: 'No files of this type',
        typeEmptyBody: 'There are no files of this type in the current view. Try another type, or choose All to see everything.',
        typeShowAll: 'View all types',
        filterEmptyTitle: 'No files match these filters',
        filterEmptyBody: 'Try another search, or change the file type or date range.',
        group_pdf: 'PDFs',
        group_doc: 'Documents',
        group_sheet: 'Spreadsheets',
        group_slides: 'Presentations',
        group_image: 'Images',
        group_archive: 'Archives',
        group_code: 'Code',
        group_audio: 'Audio',
        group_video: 'Video',
        group_other: 'Other',
        groupCount: '{count}',
        newSpaceTitle: 'New space',
        renameSpaceTitle: 'Rename space',
        spaceNameLabel: 'Space name',
        spaceNamePlaceholder: 'For example: Thesis research or Project references',
        nameRequired: 'Enter a space name.',
        cancel: 'Cancel',
        createSpace: 'Create space',
        creating: 'Creating…',
        save: 'Save',
        saving: 'Saving…',
        deleteSpaceTitle: 'Delete “{name}”?',
        deleteSpaceBody: 'All {count} uploaded file copies in this space will move to the recycle bin. DSH-generated files are not affected.',
        confirmDeleteSpace: 'Delete space',
        deleting: 'Deleting…',
        deleteFileTitle: 'Delete “{name}”?',
        deleteFileBody: 'This uploaded copy will move to the recycle bin.',
        confirmDeleteFile: 'Delete file',
        removeRecordTitle: 'Remove this record?',
        removeRecordBody: 'Only the data-space index entry is removed; the original file is untouched. It stays removed across backfills and restarts until the file is written or modified again.',
        confirmRemoveRecord: 'Remove record',
        copied: 'Path copied.',
        copyFailed: 'Copy failed. Select the path and copy it manually.',
        revealed: 'Revealed in the file manager.',
        revealFailed: 'Could not open the file manager. Copy the path instead.',
        removedRecord: 'Record removed.',
        deletedFile: 'File deleted.',
        spaceCreated: 'Created space “{name}”.',
        spaceRenamed: 'Space renamed.',
        spaceDeleted: 'Space deleted.',
        uploadedDone: 'Uploaded {count} files.',
        uploadedSomeFailed: 'Uploaded {ok} files; {failed} failed.',
        uploadFailed: 'Upload failed: {reason}',
        errNetwork: 'Could not communicate with DSH. Check that DSH is running.',
        errGeneric: 'The operation failed. Please try again later.',
        err_INVALID_SPACE_NAME: 'Enter a space name with 1 to 40 characters.',
        err_SPACE_NAME_EXISTS: 'A space with that name already exists. Choose another name.',
        err_SPACE_NOT_FOUND: 'That space was not found; it may have been deleted.',
        err_SPACE_SYSTEM: '“DSH generated” is a system space and cannot be renamed, deleted or used for uploads.',
        err_FILE_NOT_FOUND: 'That file record was not found; it may have been removed.',
        err_FILE_MISSING: 'The file is no longer at its recorded location. It may have been moved or deleted.',
        err_FILE_TOO_LARGE: 'The file exceeds the per-file upload limit.',
        err_UPLOAD_MISSING: 'The upload did not contain any file data.',
        err_REVEAL_UNAVAILABLE: 'The host could not open a file manager. Copy the path instead.',
        err_INVALID_REQUEST: 'The request is missing required information.',
        err_INTERNAL_ERROR: 'DSH could not process the request. Please try again later.',
        err_METHOD_NOT_ALLOWED: 'This operation is not supported.',
        err_INVALID_JSON: 'The request format is invalid.',
        err_REQUEST_TOO_LARGE: 'The request is too large.',
        err_INVALID_DATE_RANGE: 'The date range is invalid. Check the start and end dates.',
        pickerTitle: 'Choose from data space',
        pickerSubtitle: 'Pick files to add to the current chat draft. Nothing is sent automatically.',
        pickerSpacesLabel: 'Choose a space',
        pickerSearchPlaceholder: 'Search this space',
        pickerEmpty: 'This space has no files yet.',
        pickerEmptyHint: 'Create a space and upload files in Data space first.',
        pickerSelectAll: 'Select all listed',
        pickerClearSelection: 'Clear selection',
        pickerSelectedCount: '{count} selected',
        pickerAdd: 'Add to chat',
        pickerAdding: 'Adding to chat…',
        pickerAdded: 'Added {count} files to the current chat draft.',
        pickerAddFailed: 'Could not add to the current chat. The composer may be busy or closed; try again.',
        pickerLoadFailed: 'Could not load files.',
        pickerTruncated: 'Showing the newest {shown} of {total}. Search for a more specific name.',
        pickerLimit: 'Choose at most {files} files totaling {size} or less for one add.',
        pickerAddingFile: 'Adding {current}/{total}: {name}',
        pickerSearchEmpty: 'No matching files',
        pickerSearchEmptyBody: 'Try another query, or clear the search to see everything in this space.',
        pickerFolder: 'Show in folder',
        pickerSelectFile: 'Select {name}',
        pickerRemoveFileNotBusy: 'Adding files to the chat; please wait.',
        close: 'Close',
        sessionUnavailable: 'This chat is no longer open. Reopen it and try again.',
      },
    }

    const CSS = `
.ds-page, .ds-picker-backdrop, .ds-modal-backdrop, .ds-toast { color:var(--dsw-alias-label-primary); font-family:inherit; font-size:13px; line-height:1.6; }
.ds-page *, .ds-picker-backdrop *, .ds-modal-backdrop * { box-sizing:border-box; }
.ds-page button, .ds-page input, .ds-picker-backdrop button, .ds-picker-backdrop input, .ds-modal-backdrop button, .ds-modal-backdrop input { font:inherit; }
.ds-page button, .ds-picker-backdrop button, .ds-modal-backdrop button { color:inherit; }
.ds-page { height:100%; min-height:0; display:flex; flex-direction:column; overflow:hidden; background:var(--dsw-alias-bg-base); }
.ds-top { flex:none; padding:12px clamp(16px,2.8vw,28px); border-bottom:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-base); }
.ds-top-inner, .ds-wrap { width:100%; max-width:1160px; margin:0 auto; }
.ds-top-inner { display:flex; align-items:center; gap:11px; min-width:0; }
.ds-mark { flex:none; width:36px; height:36px; display:flex; align-items:center; justify-content:center; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-brand-primary); }
.ds-brand { min-width:0; }
.ds-brand h1 { margin:0; font-size:16px; line-height:23px; font-weight:650; letter-spacing:-.01em; }
.ds-brand p { margin:0; color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:18px; }
.ds-top-meta { margin-left:auto; display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:7px; }
.ds-pill { display:inline-flex; align-items:center; gap:4px; min-height:25px; padding:0 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:18px; white-space:nowrap; }
.ds-scroll { flex:1; min-height:0; overflow-y:auto; scrollbar-gutter:stable; }
.ds-wrap { padding:20px clamp(16px,2.8vw,28px) 48px; display:flex; flex-direction:column; gap:13px; }
.ds-layout { display:grid; grid-template-columns:236px minmax(0,1fr); gap:14px; align-items:start; }
.ds-card { min-width:0; border:1px solid var(--dsw-alias-border-l1); border-radius:16px; background:var(--dsw-alias-bg-layer-1); }
.ds-spaces { padding:12px; }
.ds-spaces-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:9px; }
.ds-section-title { margin:0; font-size:12px; line-height:20px; font-weight:650; color:var(--dsw-alias-label-primary); }
.ds-spaces-list { display:flex; flex-direction:column; gap:3px; }
.ds-space-btn { display:flex; align-items:flex-start; gap:8px; width:100%; padding:8px 8px; border:1px solid transparent; border-radius:10px; background:transparent; text-align:left; cursor:pointer; min-width:0; }
.ds-space-btn:hover { background:var(--dsw-alias-bg-layer-2); }
.ds-space-btn.is-active { border-color:var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); }
.ds-space-btn:focus-visible, .ds-btn:focus-visible, .ds-action:focus-visible, .ds-inline-btn:focus-visible, .ds-input:focus-visible, .ds-picker-close:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.ds-space-icon { flex:none; width:25px; height:25px; display:inline-flex; align-items:center; justify-content:center; border-radius:8px; color:var(--dsw-alias-brand-primary); background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-2)); }
.ds-space-copy { min-width:0; flex:1; display:flex; flex-direction:column; gap:1px; }
.ds-space-name { font-size:12.5px; line-height:19px; font-weight:600; overflow-wrap:anywhere; }
.ds-space-sub { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:17px; }
.ds-space-count { flex:none; color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:20px; padding-top:2px; font-variant-numeric:tabular-nums; }
.ds-spaces-hint { margin:8px 3px 0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.7; }
.ds-content { overflow:hidden; }
.ds-content-head { display:flex; align-items:flex-start; flex-wrap:wrap; gap:10px 14px; padding:16px 18px 13px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.ds-content-heading { min-width:140px; flex:1 1 210px; }
.ds-content-title-row { display:flex; align-items:center; flex-wrap:wrap; gap:7px; }
.ds-content-heading h2 { margin:0; font-size:17px; line-height:25px; font-weight:660; letter-spacing:-.01em; overflow-wrap:anywhere; }
.ds-tag { display:inline-flex; align-items:center; min-height:19px; padding:0 6px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-base); font-size:9.5px; line-height:16px; white-space:nowrap; }
.ds-tag.is-missing { border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,var(--dsw-alias-border-l1)); color:var(--dsw-alias-state-warn-primary); }
.ds-tag.is-accent { color:var(--dsw-alias-brand-primary); border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,var(--dsw-alias-border-l1)); }
.ds-content-meta { display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; margin:4px 0 0; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.65; }
.ds-content-actions { display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end; gap:6px; margin-left:auto; }
.ds-notice-card { margin:12px 14px 0; padding:9px 11px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.7; }
.ds-toolbar { display:flex; align-items:center; flex-wrap:wrap; gap:8px 11px; padding:10px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.ds-search-box { flex:1 1 190px; min-width:150px; }
.ds-input { display:block; width:100%; height:34px; padding:0 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:9px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-size:12.5px; line-height:22px; outline:none; }
.ds-input::placeholder { color:var(--dsw-alias-label-secondary); opacity:.78; }
.ds-input:focus { border-color:var(--dsw-alias-brand-primary); }
.ds-toolbar-note { margin-left:auto; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.6; white-space:nowrap; }
.ds-typebar { display:flex; align-items:center; min-width:0; padding:8px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); }
.ds-typebar.is-compact { padding:6px 10px; }
.ds-type-tabs { display:flex; align-items:center; gap:4px; min-width:0; max-width:100%; padding:1px; overflow-x:auto; overscroll-behavior-x:contain; scrollbar-width:thin; }
.ds-type-tab { flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center; height:30px; padding:0 12px; border:0; border-radius:999px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:20px; font-weight:500; white-space:nowrap; cursor:pointer; transition:background-color .14s ease,color .14s ease; }
.ds-typebar.is-compact .ds-type-tab { height:28px; padding:0 11px; font-size:11.5px; }
.ds-type-tab:hover:not(:disabled) { background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent); color:var(--dsw-alias-label-primary); }
.ds-type-tab.is-active { background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-label-primary); font-weight:650; }
.ds-type-tab:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:-1px; }
.ds-type-tab:disabled { opacity:.5; cursor:default; }
.ds-filter-bar { display:flex; align-items:center; flex-wrap:wrap; gap:8px 10px; padding:9px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 32%,var(--dsw-alias-bg-layer-1)); }
.ds-filter-bar.is-compact { padding:8px 12px; }
.ds-filter-label { color:var(--dsw-alias-label-secondary); font-size:11px; line-height:20px; font-weight:600; white-space:nowrap; }
.ds-filter-chips { display:flex; align-items:center; flex-wrap:wrap; gap:5px; }
.ds-chip { display:inline-flex; align-items:center; justify-content:center; min-height:27px; padding:0 9px; border:1px solid var(--dsw-alias-border-l1); border-radius:999px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-secondary); font-size:11px; line-height:18px; font-weight:600; white-space:nowrap; cursor:pointer; }
.ds-chip:hover { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
.ds-chip.is-active { border-color:var(--dsw-alias-brand-primary); background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-base)); color:var(--dsw-alias-brand-primary); }
.ds-chip:focus-visible, .ds-date-input:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.ds-date-range { display:flex; align-items:center; flex-wrap:wrap; gap:6px 9px; margin-left:auto; }
.ds-date-field { display:inline-flex; align-items:center; gap:5px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:20px; white-space:nowrap; }
.ds-date-input { height:29px; min-width:112px; max-width:138px; padding:0 7px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-size:11.5px; line-height:20px; outline:none; }
.ds-date-input:focus { border-color:var(--dsw-alias-brand-primary); }
.ds-filter-error { flex-basis:100%; margin:0; color:var(--dsw-alias-state-error-primary); font-size:11px; line-height:1.6; }
.ds-alert { display:flex; align-items:flex-start; flex-wrap:wrap; gap:8px; margin:10px 14px 0; padding:9px 11px; border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,var(--dsw-alias-border-l1)); border-radius:10px; background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 6%,var(--dsw-alias-bg-layer-1)); font-size:12px; line-height:1.65; overflow-wrap:anywhere; }
.ds-alert.is-info { border-color:var(--dsw-alias-border-l1); background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1)); color:var(--dsw-alias-label-secondary); }
.ds-alert.is-inline { margin:0 0 8px; }
.ds-list { display:flex; flex-direction:column; min-width:0; }
.ds-group { display:flex; flex-direction:column; min-width:0; }
.ds-group + .ds-group { border-top:1px solid var(--dsw-alias-border-l2); }
.ds-group-head { display:flex; align-items:center; flex-wrap:wrap; gap:2px 7px; padding:9px 16px 7px; border-bottom:1px solid var(--dsw-alias-border-l1); background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 38%,var(--dsw-alias-bg-layer-1)); }
.ds-group-title { margin:0; font-size:12px; line-height:20px; font-weight:650; }
.ds-group-count { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:18px; }
.ds-group-latest { margin-left:auto; color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:18px; white-space:nowrap; }
.ds-group .ds-file-row:last-child { border-bottom:0; }
.ds-file-row { display:grid; grid-template-columns:35px minmax(0,1fr) minmax(150px,auto); gap:11px; align-items:start; padding:12px 16px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.ds-file-row:last-child { border-bottom:0; }
.ds-file-row:hover { background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 60%,transparent); }
.ds-badge { flex:none; width:34px; height:34px; display:flex; align-items:center; justify-content:center; border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,var(--dsw-alias-border-l1)); border-radius:9px; background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-2)); color:var(--dsw-alias-brand-primary); font-size:9px; line-height:1; font-weight:700; letter-spacing:.02em; }
.ds-file-main { min-width:0; display:flex; flex-direction:column; gap:4px; }
.ds-file-name-row { display:flex; align-items:center; flex-wrap:wrap; gap:6px; min-width:0; }
.ds-file-name { font-size:13px; line-height:21px; font-weight:650; overflow-wrap:anywhere; word-break:break-word; }
.ds-file-row.is-missing .ds-file-name, .ds-file-row.is-missing .ds-file-path { color:var(--dsw-alias-label-secondary); }
.ds-file-path { margin:0; min-width:0; color:var(--dsw-alias-label-secondary); font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:10.5px; line-height:1.65; overflow-wrap:anywhere; word-break:break-all; }
.ds-file-meta { display:flex; flex-wrap:wrap; align-items:center; gap:3px 9px; color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.6; }
.ds-file-side { display:flex; flex-direction:column; align-items:flex-end; gap:2px; min-width:0; }
.ds-file-time { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.65; white-space:nowrap; font-variant-numeric:tabular-nums; }
.ds-file-size { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.65; white-space:nowrap; }
.ds-file-actions { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:2px; margin-top:3px; }
.ds-action { border:0; border-radius:6px; padding:4px 6px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.6; white-space:nowrap; cursor:pointer; }
.ds-action:hover:not(:disabled) { color:var(--dsw-alias-brand-primary); background:var(--dsw-alias-bg-layer-2); }
.ds-action.is-danger:hover:not(:disabled) { color:var(--dsw-alias-state-error-primary); }
.ds-action:disabled, .ds-btn:disabled, .ds-inline-btn:disabled { opacity:.5; cursor:default; }
.ds-btn { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-height:32px; padding:0 11px; border:1px solid var(--dsw-alias-border-l2); border-radius:9px; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-size:12px; line-height:20px; font-weight:600; white-space:nowrap; cursor:pointer; text-decoration:none; }
.ds-btn:hover:not(:disabled) { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
.ds-btn.is-primary { border-color:var(--dsw-alias-brand-primary); background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); }
.ds-btn.is-primary:hover:not(:disabled) { color:var(--dsw-alias-bg-base); background:color-mix(in srgb,var(--dsw-alias-brand-primary) 88%,var(--dsw-alias-label-primary)); border-color:var(--dsw-alias-brand-primary); }
.ds-btn.is-ghost { border-color:transparent; background:transparent; color:var(--dsw-alias-label-secondary); }
.ds-btn.is-ghost:hover:not(:disabled) { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.ds-btn.is-sm { min-height:28px; padding:0 9px; font-size:11.5px; border-radius:8px; }
.ds-btn.is-danger { color:var(--dsw-alias-state-error-primary); border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l2)); }
.ds-btn.is-danger:hover:not(:disabled) { color:var(--dsw-alias-state-error-primary); border-color:var(--dsw-alias-state-error-primary); }
.ds-inline-btn { border:0; border-radius:5px; padding:1px 4px; background:transparent; color:var(--dsw-alias-brand-primary); font-size:11px; line-height:1.55; cursor:pointer; }
.ds-inline-btn:hover { background:var(--dsw-alias-bg-layer-2); }
.ds-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:46px 22px 50px; text-align:center; color:var(--dsw-alias-label-secondary); }
.ds-empty-icon { width:42px; height:42px; display:flex; align-items:center; justify-content:center; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-brand-primary); }
.ds-empty h3 { margin:0; color:var(--dsw-alias-label-primary); font-size:13px; line-height:21px; font-weight:650; }
.ds-empty p { margin:0; max-width:440px; font-size:11.5px; line-height:1.8; }
.ds-empty-actions { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; }
.ds-loading { display:flex; align-items:center; justify-content:center; gap:8px; padding:38px 18px; color:var(--dsw-alias-label-secondary); font-size:12px; }
.ds-spinner { flex:none; width:14px; height:14px; border:2px solid color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent); border-top-color:var(--dsw-alias-brand-primary); border-radius:50%; animation:ds-spin .8s linear infinite; }
@keyframes ds-spin { to { transform:rotate(360deg); } }
.ds-load-more { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:8px; padding:13px 16px; border-top:1px solid var(--dsw-alias-border-l1); }
.ds-progress { margin:10px 14px 0; padding:10px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-2); display:flex; flex-direction:column; gap:7px; color:var(--dsw-alias-label-secondary); font-size:11.5px; }
.ds-progress-track { height:5px; border-radius:999px; background:var(--dsw-alias-bg-base); overflow:hidden; }
.ds-progress-bar { height:100%; border-radius:inherit; background:var(--dsw-alias-brand-primary); transition:width .15s ease; }
.ds-hidden-file { display:none; }
.ds-toast { position:fixed; left:50%; bottom:26px; transform:translateX(-50%); z-index:4200; max-width:min(620px,calc(100vw - 32px)); padding:10px 15px; border:1px solid var(--dsw-alias-border-l1); border-radius:11px; background:var(--dsw-alias-bg-overlay); color:var(--dsw-alias-label-primary); box-shadow:0 12px 38px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent); font-size:12.5px; line-height:1.65; overflow-wrap:anywhere; }
.ds-toast.is-error { border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,var(--dsw-alias-border-l1)); }
.ds-picker-backdrop { position:fixed; inset:0; z-index:3000; display:flex; align-items:center; justify-content:center; padding:24px; pointer-events:auto; background:color-mix(in srgb,var(--dsw-alias-label-primary) 27%,transparent); }
.ds-picker-dialog { width:min(900px,100%); max-height:min(86vh,780px); display:flex; flex-direction:column; overflow:hidden; border:1px solid var(--dsw-alias-border-l1); border-radius:18px; background:var(--dsw-alias-bg-layer-1); box-shadow:0 24px 70px color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent); }
.ds-picker-head { flex:none; display:flex; align-items:flex-start; flex-wrap:wrap; gap:10px; padding:17px 20px 10px; }
.ds-picker-heading { min-width:170px; flex:1 1 260px; }
.ds-picker-heading h2 { margin:0; font-size:17px; line-height:25px; font-weight:670; letter-spacing:-.01em; }
.ds-picker-heading p { margin:2px 0 0; color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.65; }
.ds-picker-close { margin-left:auto; flex:none; width:30px; height:30px; border:0; border-radius:8px; background:transparent; color:var(--dsw-alias-label-secondary); font-size:21px; line-height:1; cursor:pointer; }
.ds-picker-close:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
.ds-picker-body { flex:1; min-height:0; display:grid; grid-template-columns:190px minmax(0,1fr); overflow:hidden; border-top:1px solid var(--dsw-alias-border-l1); }
.ds-picker-spaces { padding:11px 10px; overflow-y:auto; border-right:1px solid var(--dsw-alias-border-l1); background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 45%,var(--dsw-alias-bg-layer-1)); }
.ds-picker-spaces-title { margin:0 3px 7px; color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:600; }
.ds-picker-main { display:flex; flex-direction:column; min-width:0; min-height:0; }
.ds-picker-toolbar { flex:none; display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.ds-picker-toolbar .ds-search-box { flex:1 1 190px; }
.ds-picker-toolbar-actions { display:flex; flex-wrap:wrap; gap:4px; align-items:center; }
.ds-picker-scroll { flex:1; min-height:150px; overflow-y:auto; padding:7px 8px 9px; }
.ds-picker-group + .ds-picker-group { margin-top:3px; border-top:1px solid var(--dsw-alias-border-l1); }
.ds-picker-group-head { display:flex; align-items:center; gap:6px; padding:8px 9px 3px; }
.ds-picker-group-title { margin:0; font-size:11px; line-height:18px; font-weight:650; color:var(--dsw-alias-label-primary); }
.ds-picker-group-count { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:18px; }
.ds-picker-group-line { flex:1; height:1px; background:var(--dsw-alias-border-l1); }
.ds-picker-row { display:flex; align-items:flex-start; gap:10px; width:100%; padding:9px 10px; border:1px solid transparent; border-radius:10px; cursor:pointer; min-width:0; }
.ds-picker-row:hover { background:var(--dsw-alias-bg-layer-2); }
.ds-picker-row.is-selected { border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 27%,var(--dsw-alias-border-l1)); background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-2)); }
.ds-picker-row input[type="checkbox"] { flex:none; width:15px; height:15px; margin:3px 0 0; accent-color:var(--dsw-alias-brand-primary); }
.ds-picker-row:focus-within { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:-2px; }
.ds-picker-file { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.ds-picker-name { font-size:12.5px; font-weight:600; line-height:1.55; overflow-wrap:anywhere; }
.ds-picker-path { color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.6; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ds-picker-submeta { display:flex; flex-wrap:wrap; gap:3px 9px; color:var(--dsw-alias-label-secondary); font-size:10.5px; line-height:1.6; }
.ds-picker-foot { flex:none; display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:11px 16px; border-top:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); }
.ds-picker-spacer { flex:1; }
.ds-picker-message { margin:0 14px 8px; padding:8px 10px; border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font-size:11.5px; line-height:1.65; }
.ds-picker-message.is-error { border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l1)); color:var(--dsw-alias-label-primary); }
.ds-modal-backdrop { position:fixed; inset:0; z-index:3500; display:flex; align-items:center; justify-content:center; padding:20px; background:color-mix(in srgb,var(--dsw-alias-label-primary) 27%,transparent); }
.ds-modal { width:min(450px,100%); display:flex; flex-direction:column; gap:12px; padding:19px 20px 16px; border:1px solid var(--dsw-alias-border-l1); border-radius:16px; background:var(--dsw-alias-bg-layer-1); box-shadow:0 22px 65px color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent); }
.ds-modal h2 { margin:0; font-size:16px; line-height:24px; font-weight:670; overflow-wrap:anywhere; }
.ds-modal p { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.8; }
.ds-field { display:flex; flex-direction:column; gap:5px; }
.ds-field > span { color:var(--dsw-alias-label-secondary); font-size:11.5px; font-weight:600; }
.ds-modal-actions { display:flex; justify-content:flex-end; flex-wrap:wrap; gap:8px; margin-top:3px; }
.ds-modal-error { margin:0; color:var(--dsw-alias-state-error-primary); font-size:11.5px; line-height:1.7; }
@media (max-width:860px) {
  .ds-layout { grid-template-columns:minmax(0,1fr); }
  .ds-spaces-list { flex-direction:row; overflow-x:auto; padding-bottom:2px; }
  .ds-space-btn { flex:0 0 auto; min-width:168px; max-width:240px; }
  .ds-spaces-hint { margin-top:5px; }
  .ds-file-row { grid-template-columns:34px minmax(0,1fr); }
  .ds-file-side { grid-column:2; align-items:flex-start; flex-direction:row; flex-wrap:wrap; justify-content:flex-start; gap:4px 10px; }
  .ds-file-actions { justify-content:flex-start; margin-top:0; }
  .ds-toolbar-note { white-space:normal; }
}
@media (max-width:680px) {
  .ds-picker-backdrop { padding:10px; }
  .ds-picker-dialog { max-height:94vh; border-radius:14px; }
  .ds-picker-body { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr); }
  .ds-picker-spaces { display:flex; align-items:center; gap:5px; overflow-x:auto; overflow-y:hidden; padding:8px 10px; border-right:0; border-bottom:1px solid var(--dsw-alias-border-l1); }
  .ds-picker-spaces-title { flex:none; margin:0 3px 0 0; }
  .ds-picker-spaces .ds-space-btn { flex:0 0 auto; min-width:144px; max-width:210px; padding:6px 7px; }
  .ds-picker-spaces .ds-space-icon { width:22px; height:22px; }
  .ds-picker-head { padding:14px 15px 9px; }
  .ds-picker-foot { padding:10px 12px; }
  .ds-top { padding-top:10px; padding-bottom:10px; }
  .ds-top-meta .ds-pill { display:none; }
  .ds-wrap { padding-top:14px; }
  .ds-content-head { padding:14px 14px 12px; }
  .ds-toolbar { padding:9px 12px; }
  .ds-filter-bar { padding:8px 12px; }
  .ds-date-range { margin-left:0; }
  .ds-file-row { padding:11px 12px; }
}

/* DSH workspace layout. All sizing follows the panel, including rightbar mode. */
.ds-page {container-type:inline-size;container-name:ds; --gutter:clamp(16px,4cqi,44px);font-size:13px;line-height:1.55}
.ds-page .ds-top {padding:24px var(--gutter) 14px;border:0}
.ds-page .ds-top-inner {max-width:1040px;margin-inline:auto;gap:12px;flex-wrap:wrap}
.ds-page .ds-mark {display:none}
.ds-page .ds-brand h1,.ds-page .ds-brand h2 {font-size:20px;font-weight:600;line-height:28px;margin:0;letter-spacing:0}
.ds-page .ds-brand p {font-size:13px;line-height:20px;white-space:normal;margin-top:4px;color:var(--dsw-alias-label-secondary)}
.ds-page .ds-wrap {width:100%;max-width:calc(1040px + 2 * var(--gutter));margin-inline:auto;padding:12px var(--gutter) 36px}
.ds-page .ds-card {border-radius:12px;box-shadow:none;background:var(--dsw-alias-bg-base)}
.ds-page .ds-btn {font-weight:500;font-size:13px;border-radius:8px;min-height:32px;box-shadow:none}
.ds-page .ds-input {border-radius:8px;font-size:13px}
.ds-page :is(summary,button,a,input,textarea,select):focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.ds-page summary{cursor:pointer;font-weight:500;color:var(--dsw-alias-label-secondary)}
.ds-page summary:hover{color:var(--dsw-alias-label-primary)}
@container ds (max-width:600px){
 .ds-page .ds-top{padding:16px 16px 8px}
 .ds-page .ds-top-inner{gap:8px;align-items:flex-start}
 .ds-page .ds-brand{min-width:min(100%,220px)}
 .ds-page .ds-brand h1,.ds-page .ds-brand h2{font-size:18px}
 .ds-page .ds-wrap{padding:10px 16px 24px}
}

.ds-page .ds-layout{grid-template-columns:minmax(174px,22%) minmax(0,1fr);gap:22px}
.ds-page .ds-spaces{border:0;padding:0;background:transparent}
.ds-page .ds-spaces-head{padding:6px 0 12px}
.ds-page .ds-spaces-list{padding:0;gap:4px}
.ds-page .ds-space-btn{border:0;border-radius:8px;padding:10px}
.ds-page .ds-space-btn.is-active,.ds-page .ds-type-tab.is-active{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.ds-page .ds-content{border:0;min-width:0}
.ds-page .ds-type-tabs{flex-wrap:wrap;gap:4px;overflow:visible}
.ds-page .ds-type-tab{font-size:12px;padding:0 9px;height:29px;border-radius:7px}
.ds-page .ds-typebar,.ds-page .ds-toolbar,.ds-page .ds-filter-bar,.ds-page .ds-content-head{padding:10px 0;background:none}
.ds-page .ds-notice-card{padding:6px 0;margin:0;border:0;background:none;font-size:12px}
.ds-notice-card p{margin:6px 0}
.ds-page .ds-toolbar{border:0;padding-bottom:2px}
.ds-page .ds-date-range{margin:0;flex-wrap:wrap}
.ds-page .ds-file-row{padding-block:10px;min-width:0}
.ds-page .ds-empty{padding:44px 16px;background:var(--dsw-alias-bg-layer-1);border-radius:12px;margin-top:16px}
@container ds (max-width:740px){.ds-page .ds-layout{grid-template-columns:1fr;gap:14px}.ds-page .ds-spaces-list{display:flex;flex-flow:row wrap}.ds-page .ds-space-btn{width:auto;max-width:100%}.ds-page .ds-spaces-hint{display:none}.ds-page .ds-content-head{flex-wrap:wrap}.ds-page .ds-search-box{min-width:0}}

/* Panel rhythm uses DSH theme tokens throughout. */
.ds-page {
  --panel-line:var(--dsw-alias-border-l1);
  --panel-soft:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base));
  --panel-hover:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,var(--dsw-alias-bg-base));
  --panel-muted:var(--dsw-alias-label-secondary);
  --panel-pad:clamp(14px,2.3cqi,22px);
  font-variant-numeric:tabular-nums;
}
.ds-page .panel-utils{display:inline-flex;align-items:center;gap:1px;flex:none;padding:2px;border-radius:10px;background:var(--panel-soft)}
.ds-page .panel-utils>button{background:transparent!important;border-radius:8px!important}
.ds-page .panel-utils>button:hover{color:var(--dsw-alias-label-primary)!important;background:var(--panel-hover)!important}
.ds-page .panel-health{width:min(448px,92vw)!important;max-height:85dvh;overflow:auto;line-height:1.55;overflow-wrap:anywhere;font-size:13px}
.ds-page .panel-health::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent)}
.ds-page .panel-health>div:first-child{padding-bottom:10px}
.ds-page .panel-health>div[aria-live] p:first-child{background:var(--panel-soft);padding:9px 12px;border-radius:8px}
.ds-page .panel-health details{padding-block:8px}
.ds-page .panel-health button:not(:disabled):hover{background:var(--panel-hover)!important}
.ds-page .panel-health input{max-width:100%;min-width:0}
.ds-page :where(h1,h2,h3){text-wrap:balance;overflow-wrap:anywhere}
.ds-page :where(button,input,textarea,select,a,summary):focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.ds-page :where(input[type=text],input[type=password],input[type=search],textarea,select):enabled:hover{border-color:var(--dsw-alias-border-l2)}
.ds-page :where(input,textarea,select){accent-color:var(--dsw-alias-label-primary)}
.ds-page summary::marker{color:var(--panel-muted);font-size:.85em}
@media (prefers-reduced-motion:no-preference){
  .ds-page :where(button,a,input,textarea,select,summary){transition:background-color .14s,border-color .14s,box-shadow .14s,color .14s}
}
.ds-page .ds-layout{gap:22px}
.ds-page .ds-spaces-head,.ds-page .ds-content-head{padding:6px 0 14px}
.ds-page .ds-space-btn{padding:11px 10px;gap:10px;border-radius:10px;border:1px solid transparent}
.ds-page .ds-space-btn.is-active{border-color:var(--panel-line);background:var(--panel-soft)}
.ds-page .ds-space-btn.is-active .ds-space-icon{background:var(--dsw-alias-bg-base)}
.ds-page .ds-space-name,.ds-page .ds-file-name{font-weight:550;font-size:13px;line-height:1.55}
.ds-page .ds-notice-card{padding:9px 12px;background:var(--panel-soft);border-radius:9px}
.ds-page .ds-type-tabs{gap:4px}
.ds-page .ds-type-tab.is-active,.ds-page .ds-chip.is-active{background:var(--panel-hover);color:var(--dsw-alias-label-primary);font-weight:600}
.ds-page .ds-filter-bar{gap:10px;padding-block:12px}
.ds-page .ds-empty{padding:clamp(32px,6cqi,64px) 16px;border:1px dashed var(--dsw-alias-border-l2);background:var(--panel-soft);line-height:1.7}
.ds-page .ds-file-row{padding-block:12px}
.ds-page .ds-file-row:hover{background:var(--panel-soft)}
@container ds (min-width:741px){.ds-page .ds-spaces{padding-right:16px;border-right:1px solid var(--panel-line);border-radius:0}}

`

    function isZh(lang) { return String(lang || '').toLowerCase().startsWith('zh') }
    function errorText(t, error) {
      const code = error && typeof error.code === 'string' ? error.code : ''
      if (code === 'NETWORK_ERROR') return t('errNetwork')
      if (code) {
        const key = 'err_' + code
        const value = t(key)
        if (typeof value === 'string' && value !== key) return value
      }
      return error && error.message ? error.message : t('errGeneric')
    }

    async function apiRequest(path, options) {
      let response
      try {
        response = await fetch(API + path, {
          credentials: 'same-origin',
          cache: 'no-store',
          ...(options || {}),
          headers: {
            accept: 'application/json',
            ...(options && options.body && typeof options.body === 'string' ? { 'content-type': 'application/json' } : {}),
            ...(options && options.headers ? options.headers : {}),
          },
        })
      } catch (cause) {
        const error = new Error('Network request failed')
        error.code = 'NETWORK_ERROR'
        error.cause = cause
        throw error
      }
      let payload
      try { payload = await response.json() } catch { payload = undefined }
      if (!response.ok || !payload || payload.ok !== true) {
        const info = payload && payload.error ? payload.error : {}
        const error = new Error(info.message || ('HTTP ' + response.status))
        error.code = info.code || ('HTTP_' + response.status)
        error.status = response.status
        throw error
      }
      return payload
    }

    function apiPost(path, body) {
      return apiRequest(path, { method: 'POST', body: JSON.stringify(body || {}) })
    }

    function uploadWithProgress(spaceId, file, onProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        const query = new URLSearchParams({ spaceId, name: file.name || '未命名文件' })
        xhr.open('POST', API + '/upload?' + query.toString())
        xhr.responseType = 'text'
        xhr.withCredentials = true
        if (xhr.upload) {
          xhr.upload.onprogress = event => {
            if (event.lengthComputable) onProgress?.(event.loaded, event.total)
          }
        }
        xhr.onerror = () => {
          const error = new Error('Network request failed')
          error.code = 'NETWORK_ERROR'
          reject(error)
        }
        xhr.onabort = () => {
          const error = new Error('Upload aborted')
          error.code = 'UPLOAD_ABORTED'
          reject(error)
        }
        xhr.onload = () => {
          let payload
          try { payload = JSON.parse(xhr.responseText) } catch { payload = undefined }
          if (xhr.status >= 200 && xhr.status < 300 && payload && payload.ok === true) {
            resolve(payload)
            return
          }
          const info = payload && payload.error ? payload.error : {}
          const error = new Error(info.message || ('HTTP ' + xhr.status))
          error.code = info.code || ('HTTP_' + xhr.status)
          error.status = xhr.status
          reject(error)
        }
        xhr.send(file)
      })
    }

    async function copyText(text) {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch { /* fall through to the selection fallback */ }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.top = '-1000px'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false
        area.remove()
        return ok === true
      } catch {
        return false
      }
    }

    function formatBytes(bytes, lang) {
      const value = Number(bytes) || 0
      if (value < 1024) return value + ' B'
      const units = ['KB', 'MB', 'GB', 'TB']
      let n = value / 1024
      let index = 0
      while (n >= 1024 && index < units.length - 1) { n /= 1024; index += 1 }
      let text
      try { text = new Intl.NumberFormat(isZh(lang) ? 'zh-CN' : 'en-US', { maximumFractionDigits: 1 }).format(n) } catch { text = n.toFixed(1) }
      return text + ' ' + units[index]
    }

    function formatDateTime(ms, lang) {
      if (!Number.isFinite(ms)) return ''
      const date = new Date(ms)
      if (Number.isNaN(date.getTime())) return ''
      try {
        return new Intl.DateTimeFormat(isZh(lang) ? 'zh-CN' : 'en-US', {
          year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
        }).format(date)
      } catch {
        try { return date.toLocaleString() } catch { return '' }
      }
    }

    function badgeLabel(name) {
      const ext = String(name || '').toLowerCase().split('.').pop()
      if (!name || !name.includes('.') || !ext || ext.length > 6) return 'FILE'
      if (ext === 'pdf') return 'PDF'
      if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'DOC'
      if (['xls', 'xlsx', 'ods', 'csv', 'tsv'].includes(ext)) return 'XLS'
      if (['ppt', 'pptx', 'odp'].includes(ext)) return 'PPT'
      if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext)) return 'IMG'
      if (['zip', 'rar', '7z', 'gz', 'tgz', 'tar', 'bz2', 'xz'].includes(ext)) return 'ZIP'
      if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'ps1', 'sh', 'json', 'yaml', 'yml', 'html', 'css', 'tex', 'c', 'cpp', 'h', 'java', 'go', 'rs'].includes(ext)) return 'CODE'
      if (['mp3', 'wav', 'm4a', 'ogg', 'flac'].includes(ext)) return 'AUDIO'
      if (['mp4', 'mov', 'webm', 'mkv', 'avi'].includes(ext)) return 'VIDEO'
      return ext.slice(0, 5).toUpperCase()
    }

    function sourceLabel(t, source) {
      switch (source) {
        case 'write': return t('sourceWrite')
        case 'edit': return t('sourceEdit')
        case 'apply_patch': return t('sourceApply')
        case 'present': return t('sourcePresent')
        case 'workspace': return t('sourceWorkspace')
        case 'workspaceChanges': return t('sourceChanges')
        case 'watch': return t('sourceWatch')
        default: return t('sourceDsh')
      }
    }

    const TYPE_GROUP_ORDER = ['doc', 'sheet', 'slides', 'pdf', 'image', 'code', 'archive', 'audio', 'video', 'other']

    function typeGroupFor(file) {
      if (file && TYPE_GROUP_ORDER.includes(file.typeGroup)) return file.typeGroup
      switch (badgeLabel(file && file.name)) {
        case 'PDF': return 'pdf'
        case 'DOC': return 'doc'
        case 'XLS': return 'sheet'
        case 'PPT': return 'slides'
        case 'IMG': return 'image'
        case 'ZIP': return 'archive'
        case 'CODE': return 'code'
        case 'AUDIO': return 'audio'
        case 'VIDEO': return 'video'
        default: return 'other'
      }
    }

    function groupFilesByType(files) {
      const groups = new Map()
      for (const file of files) {
        const id = typeGroupFor(file)
        let group = groups.get(id)
        if (!group) { group = { id, files: [], latestMtime: 0 }; groups.set(id, group) }
        group.files.push(file)
        if ((file.mtimeMs || 0) > group.latestMtime) group.latestMtime = file.mtimeMs || 0
      }
      return [...groups.values()].sort((a, b) =>
        b.latestMtime - a.latestMtime
        || TYPE_GROUP_ORDER.indexOf(a.id) - TYPE_GROUP_ORDER.indexOf(b.id))
    }

    function groupLabel(t, key) {
      const name = 'group_' + key
      const text = t(name)
      return text === name ? t('group_other') : text
    }

    function TypeTabs({ t, value, counts, onChange, disabled = false, compact = false }) {
      const current = value || null
      const totalCount = counts ? Object.values(counts).reduce((sum, count) => sum + (Number(count) || 0), 0) : null
      const options = [['all', t('typeAll')], ...TYPE_GROUP_ORDER.map(key => [key, groupLabel(t, key)])]
      return h('div', {
        className: 'ds-typebar' + (compact ? ' is-compact' : ''),
        role: 'group', 'aria-label': t('typeFilterLabel'),
      },
      h('div', { className: 'ds-type-tabs' },
        options.map(([key, label]) => {
          const active = key === 'all' ? current === null : current === key
          const count = counts ? (key === 'all' ? totalCount : (Number(counts[key]) || 0)) : null
          return h('button', {
            key, type: 'button', className: 'ds-type-tab' + (active ? ' is-active' : ''),
            'aria-pressed': active, disabled,
            title: count === null ? undefined : label + ' · ' + t('groupCount', { count }),
            onClick: () => { if (!disabled && !active) onChange(key === 'all' ? null : key) },
          }, label)
        }),
      ))
    }

    function localDateString(ts) {
      const date = new Date(ts)
      const pad = value => String(value).padStart(2, '0')
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
    }

    function parseLocalDateStart(value) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === 'string' ? value : '')
      if (!match) return null
      const year = Number(match[1]); const month = Number(match[2]); const day = Number(match[3])
      const date = new Date(year, month - 1, day, 0, 0, 0, 0)
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
      return date.getTime()
    }

    function parseLocalDateEnd(value) {
      const start = parseLocalDateStart(value)
      if (start === null) return null
      const date = new Date(start)
      date.setHours(23, 59, 59, 999)
      return date.getTime()
    }

    function dateFilterRange(filter, now = Date.now()) {
      const preset = filter && filter.preset ? filter.preset : 'all'
      if (preset === 'today' || preset === '7d' || preset === '30d') {
        const end = new Date(now); end.setHours(23, 59, 59, 999)
        const start = new Date(now); start.setHours(0, 0, 0, 0)
        if (preset === '7d') start.setDate(start.getDate() - 6)
        else if (preset === '30d') start.setDate(start.getDate() - 29)
        return { valid: true, fromMs: start.getTime(), toMs: end.getTime() }
      }
      if (preset === 'custom') {
        const rawFrom = filter && typeof filter.from === 'string' ? filter.from : ''
        const rawTo = filter && typeof filter.to === 'string' ? filter.to : ''
        const fromMs = rawFrom === '' ? null : parseLocalDateStart(rawFrom)
        const toMs = rawTo === '' ? null : parseLocalDateEnd(rawTo)
        if ((rawFrom !== '' && fromMs === null) || (rawTo !== '' && toMs === null)) {
          return { valid: false, fromMs: null, toMs: null }
        }
        if (fromMs !== null && toMs !== null && fromMs > toMs) return { valid: false, fromMs, toMs }
        return { valid: true, fromMs, toMs }
      }
      return { valid: true, fromMs: null, toMs: null }
    }

    function dateFilterDates(filter, now = Date.now()) {
      const preset = filter && filter.preset ? filter.preset : 'all'
      if (preset === 'custom') return { from: filter.from || '', to: filter.to || '' }
      if (preset === 'all') return { from: '', to: '' }
      const range = dateFilterRange(filter, now)
      return {
        from: range.fromMs === null ? '' : localDateString(range.fromMs),
        to: range.toMs === null ? '' : localDateString(range.toMs),
      }
    }

    function dateQueryRange(range) {
      return {
        fromMs: range && range.valid ? range.fromMs : null,
        toMs: range && range.valid ? range.toMs : null,
      }
    }

    function dateFilterIsActive(range) {
      return Boolean(range && range.valid && (range.fromMs !== null || range.toMs !== null))
    }

    function listQueryParams(spaceId, query, range, offset, limit, typeGroup = null) {
      const params = new URLSearchParams({ spaceId, q: query, offset: String(offset), limit: String(limit) })
      if (range && range.valid) {
        if (range.fromMs !== null) params.set('from', String(range.fromMs))
        if (range.toMs !== null) params.set('to', String(range.toMs))
      }
      if (typeGroup) params.set('typeGroup', typeGroup)
      return params
    }

    function DateFilterBar({ t, value, onChange, compact = false }) {
      const range = dateFilterRange(value)
      const dates = dateFilterDates(value)
      const active = value && value.preset ? value.preset : 'all'
      const setPreset = preset => onChange({ preset, from: '', to: '' })
      const changeDate = (field, nextValue) => {
        const next = { preset: 'custom', from: dates.from, to: dates.to }
        next[field] = nextValue
        onChange(next.from === '' && next.to === '' ? { preset: 'all', from: '', to: '' } : next)
      }
      const chips = [['all', 'dateAll'], ['today', 'dateToday'], ['7d', 'date7d'], ['30d', 'date30d']]
      return h('div', {
        className: 'ds-filter-bar' + (compact ? ' is-compact' : ''),
        role: 'group', 'aria-label': t('dateFilterLabel'),
      },
        h('span', { className: 'ds-filter-label' }, t('dateFilterLabel')),
        h('div', { className: 'ds-filter-chips' },
          chips.map(([key, label]) => h('button', {
            key, type: 'button', className: 'ds-chip' + (active === key ? ' is-active' : ''),
            'aria-pressed': active === key, onClick: () => setPreset(key),
          }, t(label))),
        ),
        h('div', { className: 'ds-date-range' },
          h('label', { className: 'ds-date-field' },
            h('span', null, t('dateFrom')),
            h('input', {
              className: 'ds-date-input', type: 'date', value: dates.from, 'aria-label': t('dateFrom'),
              max: dates.to || undefined, onChange: event => changeDate('from', event.target.value),
            }),
          ),
          h('label', { className: 'ds-date-field' },
            h('span', null, t('dateTo')),
            h('input', {
              className: 'ds-date-input', type: 'date', value: dates.to, 'aria-label': t('dateTo'),
              min: dates.from || undefined, onChange: event => changeDate('to', event.target.value),
            }),
          ),
        ),
        !range.valid ? h('p', { className: 'ds-filter-error', role: 'alert' }, t('dateRangeInvalid')) : null,
      )
    }

    function SpaceGlyph({ size = 15, generated = false }) {
      if (generated) {
        return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true },
          h('path', { d: 'M10 2.2 11.8 6.4 16 8.2l-4.2 1.8L10 14.2 8.2 10 4 8.2l4.2-1.8L10 2.2Z', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' }),
          h('path', { d: 'M15.6 12.8 16.4 14.6 18.2 15.4l-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8.8-1.8Z', fill: 'currentColor' }),
        )
      }
      return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M2.8 6.3c0-1 .8-1.8 1.8-1.8h3.3c.6 0 1.1.2 1.5.6l1 1c.3.3.8.5 1.2.5h4.8c1 0 1.8.8 1.8 1.8v6.1c0 1-.8 1.8-1.8 1.8H4.6c-1 0-1.8-.8-1.8-1.8V6.3Z', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' }),
        h('path', { d: 'M2.8 7.6h14.4', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      )
    }

    function MarkGlyph({ size = 20 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3.6 8c0-1.3 1-2.3 2.3-2.3h4.2c.7 0 1.4.3 1.9.8l1.1 1.1c.4.4 1 .6 1.6.6h5.4c1.3 0 2.3 1 2.3 2.3v7.1c0 1.3-1 2.3-2.3 2.3H5.9c-1.3 0-2.3-1-2.3-2.3V8Z', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round' }),
        h('path', { d: 'M3.6 9.7h16.8M8 13h6M8 16.2h4', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
      )
    }

    function Spinner({ label }) {
      return h('span', { className: 'ds-loading', role: 'status' },
        h('span', { className: 'ds-spinner', 'aria-hidden': 'true' }),
        h('span', null, label),
      )
    }

    function Toast({ notice }) {
      if (!notice) return null
      return h('div', { className: 'ds-toast' + (notice.kind === 'error' ? ' is-error' : ''), role: notice.kind === 'error' ? 'alert' : 'status' }, notice.text)
    }

    function useTrap(dialogRef, onEscape, closeOnBackdrop) {
      const callbacks = useRef({ onEscape, closeOnBackdrop })
      callbacks.current = { onEscape, closeOnBackdrop }
      useEffect(() => {
        const previous = document.activeElement
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const focusFirst = () => {
          const root = dialogRef.current
          if (!root) return
          const target = root.querySelector('[data-modal-autofocus]')
            || root.querySelector('input:not([disabled]), button:not([disabled]), [href], select:not([disabled]), textarea:not([disabled])')
          if (target && typeof target.focus === 'function') target.focus()
          else if (typeof root.focus === 'function') root.focus()
        }
        const focusTimer = window.setTimeout(focusFirst, 0)
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            callbacks.current.onEscape?.()
            return
          }
          if (event.key !== 'Tab' || !dialogRef.current) return
          const nodes = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
            .filter(node => node.offsetParent !== null)
          if (nodes.length === 0) { event.preventDefault(); return }
          const first = nodes[0]
          const last = nodes[nodes.length - 1]
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          window.clearTimeout(focusTimer)
          document.removeEventListener('keydown', onKeyDown)
          document.body.style.overflow = previousOverflow
          if (previous && previous.isConnected && typeof previous.focus === 'function') {
            try { previous.focus() } catch { /* component disappeared */ }
          }
        }
      }, [])
      const onBackdrop = event => { if (event.target === event.currentTarget) callbacks.current.closeOnBackdrop?.() }
      return onBackdrop
    }

    function Modal({ title, onClose, children, labelledBy = 'ds-modal-title' }) {
      const ref = useRef(null)
      const onBackdrop = useTrap(ref, onClose, onClose)
      return h('div', { className: 'ds-modal-backdrop', onMouseDown: onBackdrop },
        h('section', { ref, className: 'ds-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': labelledBy, tabIndex: -1 },
          h('h2', { id: labelledBy }, title),
          children,
        ),
      )
    }

    function SpaceNameDialog({ t, mode, initialName, onClose, onSubmit }) {
      const [name, setName] = useState(initialName || '')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const submittingRef = useRef(false)
      async function submit(event) {
        event.preventDefault()
        if (submittingRef.current) return
        const clean = name.trim()
        if (clean === '') { setError(t('nameRequired')); return }
        submittingRef.current = true
        setBusy(true)
        setError('')
        try {
          await onSubmit(clean)
        } catch (cause) {
          setError(errorText(t, cause))
          setBusy(false)
          submittingRef.current = false
        }
      }
      return h(Modal, { title: t(mode === 'rename' ? 'renameSpaceTitle' : 'newSpaceTitle'), onClose: busy ? undefined : onClose },
        h('form', { onSubmit: submit, noValidate: true, style: { display: 'contents' } },
          h('label', { className: 'ds-field' },
            h('span', null, t('spaceNameLabel')),
            h('input', {
              className: 'ds-input', value: name, maxLength: 40, autoFocus: true,
              placeholder: t('spaceNamePlaceholder'), disabled: busy,
              onChange: event => { setName(event.target.value); if (error) setError('') },
              'aria-invalid': error ? 'true' : undefined,
            }),
          ),
          error ? h('p', { className: 'ds-modal-error', role: 'alert' }, error) : null,
          h('div', { className: 'ds-modal-actions' },
            h('button', { type: 'button', className: 'ds-btn', onClick: onClose, disabled: busy }, t('cancel')),
            h('button', { type: 'submit', className: 'ds-btn is-primary', disabled: busy }, busy ? t(mode === 'rename' ? 'saving' : 'creating') : t(mode === 'rename' ? 'save' : 'createSpace')),
          ),
        ),
      )
    }

    function ConfirmDialog({ t, title, body, confirmLabel, danger, onClose, onConfirm }) {
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const submittingRef = useRef(false)
      async function confirm() {
        if (submittingRef.current) return
        submittingRef.current = true
        setBusy(true)
        setError('')
        try { await onConfirm() } catch (cause) {
          setError(errorText(t, cause))
          setBusy(false)
          submittingRef.current = false
        }
      }
      return h(Modal, { title, onClose: busy ? undefined : onClose },
        h('p', null, body),
        error ? h('p', { className: 'ds-modal-error', role: 'alert' }, error) : null,
        h('div', { className: 'ds-modal-actions' },
          h('button', { type: 'button', className: 'ds-btn', onClick: onClose, disabled: busy }, t('cancel')),
          h('button', { type: 'button', className: 'ds-btn ' + (danger ? 'is-danger' : 'is-primary'), onClick: confirm, disabled: busy }, busy ? t('deleting') : confirmLabel),
        ),
      )
    }

    function EmptyState({ title, body, children }) {
      return h('div', { className: 'ds-empty' },
        h('div', { className: 'ds-empty-icon', 'aria-hidden': 'true' }, h(MarkGlyph, { size: 22 })),
        h('h3', null, title),
        h('p', null, body),
        children || null,
      )
    }

    function Library({spaceId,files,overview,refresh}){
      const [ids,pick]=useState([]),[result,show]=useState({}),[query,input]=useState(''),[target,move]=useState('')
      const [busy,wait]=useState(false)
      const run=async(op,value=query,list=ids,offset=0)=>{
        wait(true)
        try{
          const r=await apiPost('/library',{op,spaceId,value,ids:list,offset})
          if(r.zip){
            const a=document.createElement('a')
            a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(r.zip),c=>c.charCodeAt(0))]))
            a.download='资料.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
          }else{
            show({...r,op,value,source:files.find(x=>x.id===list[0])?.name})
            if(!r.items&&!r.compiled){refresh();pick([])}
          }
        }catch(e){show({note:e.message})}finally{wait(false)}
      }
      const btn=(label,action)=>h('button',{type:'button',className:'ds-btn is-sm',disabled:busy,onClick:action},label)
      return h('details',{className:'ds-notice-card'},
        h('summary',null,'文件管理 · 全文检索 · 回收站'),
        h('div',{style:{display:'flex',gap:6,flexWrap:'wrap',marginBlock:8}},
          h('input',{value:query,onChange:e=>input(e.target.value),placeholder:'关键词、标签或新名称前缀'}),
          btn('查正文',()=>run('find')),btn('查重复',()=>run('duplicates')),btn('收藏夹',()=>run('stars')),btn('最近',()=>run('recent')),btn('回收站',()=>run('trash')),btn('当前列表',()=>show({})),
          h('select',{value:target,onChange:e=>move(e.target.value)},h('option',{value:''},'目标空间'),...(overview?.spaces||[]).filter(s=>s.kind!=='generated').map(s=>h('option',{key:s.id,value:s.id},s.name))),
          btn('移动',()=>run('move',target)),btn('批量改名',()=>query.trim()&&window.confirm('按前缀和序号改名 '+ids.length+' 项？')&&run('rename')),btn('设置标签',()=>run('tags')),btn('合并文档',()=>run('compile')),btn('导出 ZIP · '+ids.length,()=>run('export'))),
        h('small',null,busy?'处理中…':result.note||'正文支持 2 MB 内文本、代码、PDF 和 DOCX。恢复上传文件前请选择目标空间。'),
        result.compiled?h('div',null,
          btn('下载合并稿',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([result.compiled],{type:'text/markdown'}));a.download='合并稿.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}),
          linkOut('translate-excel','批量翻译合并稿',()=>({name:'合并稿.md',text:result.compiled})),
          h('pre',{style:{whiteSpace:'pre-wrap',maxHeight:120,overflow:'auto'}},result.compiled.slice(0,2000))):null,
        result.op==='find'?h('div',null,result.offset?btn('上一页',()=>run('find',result.value,ids,result.offset-100)):null,
          result.total?'第 '+(1+result.offset/100)+' 页':'',result.offset+100<result.total?btn('下一页',()=>run('find',result.value,ids,result.offset+100)):null):null,
        h('div',{style:{maxHeight:220,overflow:'auto'}},result.preview&&result.preview!=='仅支持 2 MB 以内的文本预览'?h('div',null,
            linkOut('translate-excel','翻译预览内容',()=>({name:result.source||'资料.txt',text:result.preview})),
            linkOut('code-atlas','解读预览代码',()=>({name:result.source||'资料.txt',text:result.preview})),
            linkOut('side-chat','讨论预览内容',()=>({name:result.source||'资料.txt',text:result.preview}))):null,result.preview!==undefined?h('pre',{style:{whiteSpace:'pre-wrap'}},result.preview):null,
          (result.items||files).slice(0,500).map(f=>h('div',{key:f.key||f.id,style:{display:'flex',gap:5,alignItems:'center',marginBlock:4}},
            result.op==='trash'?h(React.Fragment,null,btn('恢复',()=>run('restore',f.key)),btn('彻底移除',()=>window.confirm('从回收站永久移除 '+f.name+'？')&&run('purge',f.key))):h(React.Fragment,null,
              h('input',{type:'checkbox',checked:ids.includes(f.id),onChange:()=>pick(ids.includes(f.id)?ids.filter(x=>x!==f.id):ids.concat(f.id))}),
              btn(f.star?'★':'☆',()=>run('star','',[f.id])),btn('预览',()=>run('preview','',[f.id]))),
            f.name+' '+(f.tags||''))),result.items?.length>500?'仅显示前 500 项':null))
    }
    function DataSpacePage({ appCtx }) {
      const ctx = appCtx
      const [, forceLocale] = React.useReducer(value => value + 1, 0)
      useEffect(() => ctx.locale.subscribe(() => forceLocale()), [ctx])
      const lang = (ctx.locale.getSnapshot ? ctx.locale.getSnapshot().active : ctx.locale.getLocale().active) || 'en'
      const t = ctx.locale.bind(NS)

      const [overview, setOverview] = useState(null)
      const [overviewError, setOverviewError] = useState(false)
      const [spaceId, setSpaceIdState] = useState('generated')
      const [query, setQuery] = useState('')
      const [appliedQuery, setAppliedQuery] = useState('')
      const [dateFilter, setDateFilter] = useState({ preset: 'all', from: '', to: '' })
      const [typeGroup, setTypeGroup] = useState(null)
      const [typeCounts, setTypeCounts] = useState(null)
      const [files, setFiles] = useState([])
      const [filesTotal, setFilesTotal] = useState(0)
      const [filesHasMore, setFilesHasMore] = useState(false)
      const [filesLoading, setFilesLoading] = useState(true)
      const [filesError, setFilesError] = useState(null)
      const [loadingMore, setLoadingMore] = useState(false)
      const [refreshTick, setRefreshTick] = useState(0)
      const [dialog, setDialog] = useState(null)
      const [notice, setNotice] = useState(null)
      const [uploading, setUploading] = useState(null)
      const fileInputRef = useRef(null)
      const filesSeq = useRef(0)
      const lastListKey = useRef('')
      const uploadBusyRef = useRef(false)
      const dateRange = dateFilterRange(dateFilter)
      const dateRangeKey = dateRange.valid ? `${dateRange.fromMs ?? ''}|${dateRange.toMs ?? ''}` : 'invalid'
      const dateFilterActive = dateFilterIsActive(dateRange)
      const typeFilterActive = typeGroup !== null

      const setSpaceId = id => {
        setSpaceIdState(id)
      }
      const refreshEverything = () => setRefreshTick(value => value + 1)
      const showNotice = text => setNotice({ text, kind: 'ok' })
      const showError = text => setNotice({ text, kind: 'error' })

      useEffect(() => {
        if (!notice) return
        const timer = window.setTimeout(() => setNotice(null), 5000)
        return () => window.clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        let alive = true
        apiRequest('/overview').then(data => {
          if (!alive) return
          setOverview(data.overview)
          setOverviewError(false)
        }).catch(() => { if (alive) setOverviewError(true) })
        return () => { alive = false }
      }, [refreshTick])

      useEffect(() => {
        if (!overview) return
        if (!overview.spaces.some(space => space.id === spaceId)) setSpaceId('generated')
      }, [overview])

      useEffect(() => {
        const timer = window.setTimeout(() => setAppliedQuery(query), 220)
        return () => window.clearTimeout(timer)
      }, [query])

      useEffect(() => {
        const listKey = spaceId + '\u0000' + appliedQuery + '\u0000' + dateRangeKey + '\u0000' + (typeGroup || '')
        const changed = lastListKey.current !== listKey
        lastListKey.current = listKey
        const seq = ++filesSeq.current
        let alive = true
        if (changed) setFiles([])
        setFilesLoading(true)
        setFilesError(null)
        if (!dateRange.valid) {
          setFilesTotal(0)
          setFilesHasMore(false)
          setFilesLoading(false)
          return () => { alive = false }
        }
        const params = listQueryParams(spaceId, appliedQuery, dateRange, 0, 200, typeGroup)
        apiRequest('/files?' + params.toString()).then(data => {
          if (!alive || seq !== filesSeq.current) return
          setFiles(data.files)
          setFilesTotal(data.total)
          setFilesHasMore(data.hasMore)
          setTypeCounts(data.typeCounts || null)
          setFilesLoading(false)
        }).catch(error => {
          if (!alive || seq !== filesSeq.current) return
          setFilesError(error)
          setFilesLoading(false)
        })
        return () => { alive = false }
      }, [spaceId, appliedQuery, dateRangeKey, refreshTick, typeGroup])

      useEffect(() => {
        let timer, delay=5000
        function tick(event){
          window.clearTimeout(timer)
          if(event)delay=5000
          if(document.visibilityState==='visible'&&!dialog&&!uploading)setRefreshTick(n=>n+1)
          timer=window.setTimeout(tick,delay)
          delay=Math.min(60000,delay*2)
        }
        timer=window.setTimeout(tick,delay)
        window.addEventListener('focus',tick)
        document.addEventListener('visibilitychange',tick)
        return ()=>{window.clearTimeout(timer);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick)}
      }, [dialog, uploading])

      const selectedSpace = overview ? overview.spaces.find(space => space.id === spaceId) || null : null
      const isGenerated = spaceId === 'generated'
      const backfill = overview && overview.backfill ? overview.backfill : null
      const maxUploadBytes = overview && overview.maxUploadBytes ? overview.maxUploadBytes : 0

      async function loadMore() {
        if (loadingMore || filesLoading || !filesHasMore || !dateRange.valid) return
        setLoadingMore(true)
        const requestSeq = filesSeq.current
        const requestKey = lastListKey.current
        try {
          const params = listQueryParams(spaceId, appliedQuery, dateRange, files.length, 200, typeGroup)
          const data = await apiRequest('/files?' + params.toString())
          // A space or search switch while this page was in flight must never
          // append the old space's files to the new list.
          if (requestSeq !== filesSeq.current || requestKey !== lastListKey.current) return
          setFiles(previous => {
            const seen = new Set(previous.map(file => file.id))
            return [...previous, ...data.files.filter(file => !seen.has(file.id))]
          })
          setFilesTotal(data.total)
          setFilesHasMore(data.hasMore)
        } catch (error) {
          showError(errorText(t, error))
        } finally {
          setLoadingMore(false)
        }
      }

      async function copyPath(file) {
        const ok = await copyText(file.path)
        if (ok) showNotice(t('copied'))
        else showError(t('copyFailed'))
      }

      async function reveal(file) {
        try {
          await apiPost('/files/reveal', { id: file.id })
          showNotice(t('revealed'))
        } catch (error) {
          if (error.code === 'REVEAL_UNAVAILABLE') showError(t('revealFailed'))
          else showError(errorText(t, error))
        }
      }

      function openRemove(file) {
        setDialog({ type: 'removeFile', file })
      }

      function onPickUpload(event) {
        const picked = event.target.files ? [...event.target.files] : []
        event.target.value = ''
        if (picked.length === 0 || uploading || uploadBusyRef.current) return
        if (!selectedSpace || selectedSpace.readonly) return
        if (maxUploadBytes > 0 && picked.some(file => file.size > maxUploadBytes)) {
          showError(t('err_FILE_TOO_LARGE'))
          return
        }
        uploadBusyRef.current = true
        void (async () => {
          let ok = 0
          let failed = 0
          let firstError = null
          for (let index = 0; index < picked.length; index += 1) {
            const file = picked[index]
            setUploading({ name: file.name, current: index + 1, total: picked.length, loaded: 0, totalBytes: file.size })
            try {
              await uploadWithProgress(spaceId, file, (loaded, totalBytes) => {
                setUploading(current => current ? { ...current, loaded, totalBytes } : current)
              })
              ok += 1
            } catch (error) {
              failed += 1
              if (!firstError) firstError = error
            }
          }
          setUploading(null)
          uploadBusyRef.current = false
          if (failed > 0 && ok === 0) showError(t('uploadFailed', { reason: errorText(t, firstError) }))
          else if (failed > 0) showError(t('uploadedSomeFailed', { ok, failed }))
          else showNotice(t('uploadedDone', { count: ok }))
          refreshEverything()
        })()
      }

      async function submitSpaceName(name) {
        if (dialog && dialog.type === 'rename' && selectedSpace) {
          await apiPost('/spaces/rename', { id: selectedSpace.id, name })
          setDialog(null)
          showNotice(t('spaceRenamed'))
          refreshEverything()
        } else {
          const data = await apiPost('/spaces/create', { name })
          setDialog(null)
          showNotice(t('spaceCreated', { name: data.space.name }))
          setSpaceId(data.space.id)
          setQuery('')
          setAppliedQuery('')
          refreshEverything()
        }
      }

      async function confirmRemoveFile() {
        if (!dialog || !dialog.file) return
        const file = dialog.file
        await apiPost('/files/remove', { id: file.id })
        setDialog(null)
        if (file.kind === 'upload') showNotice(t('deletedFile'))
        else showNotice(t('removedRecord'))
        refreshEverything()
      }

      async function confirmDeleteSpace() {
        if (!selectedSpace) return
        await apiPost('/spaces/delete', { id: selectedSpace.id })
        setDialog(null)
        showNotice(t('spaceDeleted'))
        setSpaceId('generated')
        setQuery('')
        setAppliedQuery('')
        refreshEverything()
      }

      function onSpaceSelect(id) {
        if (id === spaceId || uploading) return
        setSpaceId(id)
        setQuery('')
        setAppliedQuery('')
        setDialog(null)
      }

      const uploadPercent = uploading && uploading.totalBytes > 0
        ? Math.min(100, Math.round((uploading.loaded / uploading.totalBytes) * 100))
        : null
      let emptyTitle
      let emptyBody
      if (appliedQuery) {
        const extraFilters = dateFilterActive || typeFilterActive
        emptyTitle = t(extraFilters ? 'filterEmptyTitle' : 'noSearchResultsTitle')
        emptyBody = t(extraFilters ? 'filterEmptyBody' : 'noSearchResultsBody')
      } else if (dateFilterActive && typeFilterActive) {
        emptyTitle = t('filterEmptyTitle')
        emptyBody = t('filterEmptyBody')
      } else if (typeFilterActive) {
        emptyTitle = t('typeEmptyTitle')
        emptyBody = t('typeEmptyBody')
      } else if (dateFilterActive) {
        emptyTitle = t('dateEmptyTitle')
        emptyBody = t('dateEmptyBody')
      } else {
        emptyTitle = t(isGenerated ? 'generatedEmptyTitle' : 'spaceEmptyTitle')
        emptyBody = t(isGenerated ? 'generatedEmptyBody' : 'spaceEmptyBody')
      }

      let content
      if (overviewError && !overview) {
        content = h('section', { className: 'ds-card ds-alert', role: 'alert' },
          h('span', null, t('loadFailed')),
          h('button', { type: 'button', className: 'ds-btn is-sm', onClick: refreshEverything }, t('retry')),
        )
      } else if (!overview) {
        content = h('div', { className: 'ds-card' }, h(Spinner, { label: t('loading') }))
      } else {
        const workspaceMade = h('div', { className: 'ds-layout' },
          h('aside', { className: 'ds-card ds-spaces', 'aria-label': t('spacesTitle') },
            h('div', { className: 'ds-spaces-head' },
              h('h2', { className: 'ds-section-title' }, t('spacesTitle')),
              h('button', { type: 'button', className: 'ds-btn is-ghost is-sm', disabled: Boolean(uploading), onClick: () => setDialog({ type: 'create' }) }, '+ ' + t('newSpace')),
            ),
            h('div', { className: 'ds-spaces-list', role: 'navigation', 'aria-label': t('spacesTitle') },
              overview.spaces.map(space => h('button', {
                key: space.id, type: 'button', className: 'ds-space-btn' + (space.id === spaceId ? ' is-active' : ''),
                'aria-current': space.id === spaceId ? 'page' : undefined, disabled: Boolean(uploading), onClick: () => onSpaceSelect(space.id),
              },
              h('span', { className: 'ds-space-icon', 'aria-hidden': 'true' }, h(SpaceGlyph, { generated: space.kind === 'generated' })),
              h('span', { className: 'ds-space-copy' },
                h('span', { className: 'ds-space-name' }, space.kind === 'generated' ? t('generatedName') : space.name),
                h('span', { className: 'ds-space-sub' }, space.kind === 'generated' ? t('generatedTag') : t('userTag')),
              ),
              h('span', { className: 'ds-space-count' }, String(space.count)),
              )),
            ),
            overview.spaces.length <= 1 ? h('p', { className: 'ds-spaces-hint' }, t('noSpaces')) : null,
          ),
          h('section', { className: 'ds-card ds-content', 'aria-label': selectedSpace ? (selectedSpace.kind === 'generated' ? t('generatedName') : selectedSpace.name) : t('title') },
            h('div', { className: 'ds-content-head' },
              h('div', { className: 'ds-content-heading' },
                h('div', { className: 'ds-content-title-row' },
                  h('h2', null, selectedSpace ? (selectedSpace.kind === 'generated' ? t('generatedName') : selectedSpace.name) : t('title')),
                  selectedSpace ? h('span', { className: 'ds-tag' + (selectedSpace.kind === 'generated' ? ' is-accent' : '') }, selectedSpace.kind === 'generated' ? t('generatedTag') : t('userTag')) : null,
                ),
                h('p', { className: 'ds-content-meta' },
                  h('span', null, t('fileCount', { count: filesTotal })),
                  selectedSpace && selectedSpace.latestMtime ? h('span', null, t('latestUpdate', { time: formatDateTime(selectedSpace.latestMtime, lang) })) : null,
                ),
              ),
              h('div', { className: 'ds-content-actions' },
                selectedSpace && !selectedSpace.readonly ? h(React.Fragment, null,
                  h('input', { ref: fileInputRef, className: 'ds-hidden-file', type: 'file', multiple: true, onChange: onPickUpload, 'aria-hidden': 'true', tabIndex: -1 }),
                  h('button', { type: 'button', className: 'ds-btn is-primary', disabled: Boolean(uploading), onClick: () => fileInputRef.current?.click() }, uploading ? t('uploading') : t('upload')),
                  h('button', { type: 'button', className: 'ds-btn is-ghost is-sm', disabled: Boolean(uploading), onClick: () => setDialog({ type: 'rename' }) }, t('rename')),
                  h('button', { type: 'button', className: 'ds-btn is-danger is-sm', disabled: Boolean(uploading), onClick: () => setDialog({ type: 'deleteSpace' }) }, t('deleteSpace')),
                ) : null,
              ),
            ),
            h(Library,{key:spaceId,spaceId,files,overview,refresh:refreshEverything}),
            h(TypeTabs, { t, value: typeGroup, counts: typeCounts, onChange: setTypeGroup }),
            selectedSpace && selectedSpace.kind === 'generated' ? h('details', { className: 'ds-notice-card' }, h('summary', null, t('generatedTag')), h('p', null, t('generatedNotice'))) : null,
            backfill && backfill.running ? h('div', { className: 'ds-alert is-info', role: 'status' }, t('backfillRunning', { processed: backfill.processed || 0, total: backfill.total || 0 })) : null,
            backfill && !backfill.running && (backfill.failed > 0 || backfill.error) ? h('div', { className: 'ds-alert is-info' }, t('backfillFailed')) : null,
            overviewError ? h('div', { className: 'ds-alert', role: 'alert' }, t('loadFailed'), ' ', h('button', { type: 'button', className: 'ds-inline-btn', onClick: refreshEverything }, t('retry'))) : null,
            uploading ? h('div', { className: 'ds-progress', role: 'status' },
              h('span', null, t('uploadingFile', { name: uploading.name, current: uploading.current, total: uploading.total })),
              h('div', { className: 'ds-progress-track', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': uploadPercent === null ? undefined : uploadPercent },
                h('div', { className: 'ds-progress-bar', style: uploadPercent === null ? { width: '35%' } : { width: uploadPercent + '%' } }),
              ),
            ) : null,
            h('div', { className: 'ds-toolbar' },
              h('div', { className: 'ds-search-box' },
                h('input', {
                  className: 'ds-input', type: 'search', value: query, disabled: !selectedSpace,
                  placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder'),
                  onChange: event => setQuery(event.target.value),
                }),
              ),
              
              h('button', { type: 'button', className: 'ds-btn is-ghost is-sm', onClick: refreshEverything, 'aria-label': t('refresh') }, t('refresh')),
            ),
            h(DateFilterBar, { t, value: dateFilter, onChange: setDateFilter }),
            filesError && files.length > 0 ? h('div', { className: 'ds-alert', role: 'alert' }, errorText(t, filesError), ' ', h('button', { type: 'button', className: 'ds-inline-btn', onClick: refreshEverything }, t('retry'))) : null,
            filesLoading && files.length === 0
              ? h(Spinner, { label: t('loading') })
              : !dateRange.valid
                ? h('div', { className: 'ds-empty' }, h('p', null, t('dateRangeInvalid')))
                : filesError && files.length === 0
                  ? h('div', { className: 'ds-alert', role: 'alert' }, errorText(t, filesError), ' ', h('button', { type: 'button', className: 'ds-inline-btn', onClick: refreshEverything }, t('retry')))
                  : files.length === 0
                    ? h(EmptyState, {
                      title: emptyTitle,
                      body: emptyBody,
                    }, (appliedQuery || typeFilterActive || dateFilterActive || (!isGenerated && !uploading)) ? h('div', { className: 'ds-empty-actions' },
                      appliedQuery ? h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => { setQuery(''); setAppliedQuery('') } }, t('clearSearch')) : null,
                      typeFilterActive ? h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setTypeGroup(null) }, t('typeShowAll')) : null,
                      dateFilterActive ? h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setDateFilter({ preset: 'all', from: '', to: '' }) }, t('dateAll')) : null,
                      (!appliedQuery && !typeFilterActive && !dateFilterActive && !isGenerated && !uploading ? h('button', { type: 'button', className: 'ds-btn is-primary is-sm', onClick: () => fileInputRef.current?.click() }, t('upload')) : null),
                    ) : null)
                    : h('div', { className: 'ds-list', 'aria-busy': filesLoading ? 'true' : undefined },
                      groupFilesByType(files).map(group => h('section', {
                        key: group.id, className: 'ds-group', 'aria-labelledby': 'ds-group-' + group.id,
                      },
                        h('div', { className: 'ds-group-head' },
                          h('h3', { id: 'ds-group-' + group.id, className: 'ds-group-title' }, groupLabel(t, group.id)),
                          h('span', { className: 'ds-group-count' }, t('groupCount', { count: group.files.length })),
                          h('span', { className: 'ds-group-latest' }, t('latestUpdate', { time: formatDateTime(group.latestMtime, lang) })),
                        ),
                        h('div', { className: 'ds-group-body' },
                          group.files.map(file => h('article', { key: file.id, className: 'ds-file-row' + (file.exists === false ? ' is-missing' : '') },
                            h('span', { className: 'ds-badge', 'aria-hidden': 'true' }, badgeLabel(file.name)),
                            h('div', { className: 'ds-file-main' },
                              h('div', { className: 'ds-file-name-row' },
                                h('span', { className: 'ds-file-name', title: file.name }, file.name),
                                file.exists === false ? h('span', { className: 'ds-tag is-missing' }, t('missing')) : null,
                              ),
                              h('p', { className: 'ds-file-path', title: file.path }, file.path),
                              h('div', { className: 'ds-file-meta' },
                                file.kind === 'upload'
                                  ? h('span', null, t('userTag'))
                                  : h(React.Fragment, null,
                                      h('span', { title: file.sessionId || undefined }, sourceLabel(t, file.source)),
                                      h('span', null, t('generatedTag')),
                                    ),
                              ),
                            ),
                            h('div', { className: 'ds-file-side' },
                              h('span', { className: 'ds-file-time', title: t('modified', { time: formatDateTime(file.mtimeMs, lang) }) }, formatDateTime(file.mtimeMs, lang)),
                              h('span', { className: 'ds-file-size' }, formatBytes(file.size, lang)),
                              h('div', { className: 'ds-file-actions' },
                                h('button', { type: 'button', className: 'ds-action', onClick: () => copyPath(file) }, t('copyPath')),
                                h('button', { type: 'button', className: 'ds-action', disabled: file.exists === false, onClick: () => reveal(file) }, t('reveal')),
                                h('button', { type: 'button', className: 'ds-action is-danger', onClick: () => openRemove(file) }, file.kind === 'upload' ? t('deleteFileCta') : t('removeRecord')),
                              ),
                            ),
                          )),
                        ),
                      )),
                      filesHasMore ? h('div', { className: 'ds-load-more' },
                        h('button', { type: 'button', className: 'ds-btn', disabled: loadingMore, onClick: loadMore }, loadingMore ? t('loadingMore') : t('loadMore')),
                      ) : null,
                    ),
          ),
        )
        content = workspaceMade
      }

      return h('div', { className: 'ds-page' },
        h('style', null, CSS),
        h('header', { className: 'ds-top' },
          h('div', { className: 'ds-top-inner' },
            h('span', { className: 'ds-mark', 'aria-hidden': 'true' }, h(MarkGlyph, { size: 21 })),
            h('div', { className: 'ds-brand' },
              h('h1', null, t('title')),
              h('p', null, t('lead')),
            ),
            h('div', { className: 'ds-top-meta' }, h(EnvironmentCheck),
              h('span', { className: 'ds-pill' }, t('sortHint')),
            ),
          ),
        ),
        h('div', { className: 'ds-scroll' },
          h(LinkInbox,{disabled:!!uploading,caption:!selectedSpace||selectedSpace.readonly?'请先选择或新建个人空间':'保存至 '+selectedSpace.name,accept:async item=>{
            if(!selectedSpace||selectedSpace.readonly||spaceId==='generated')throw Error('请在下方选择或新建可写空间')
            if(uploadBusyRef.current)throw Error('正在上传，请稍后重试')
            const file=item.file||new File([item.text],item.name.split(/[\\/]/).pop(),{type:'text/plain'})
            if(maxUploadBytes>0&&file.size>maxUploadBytes)throw Error('文件过大')
            uploadBusyRef.current=true
            try{await uploadWithProgress(spaceId,file,()=>{});showNotice('已保存到 '+selectedSpace.name);refreshEverything()}
            finally{uploadBusyRef.current=false}
          }}),
          h('div', { className: 'ds-wrap' }, content),
        ),
        dialog && dialog.type === 'create' ? h(SpaceNameDialog, {
          t, mode: 'create', initialName: '', onClose: () => setDialog(null), onSubmit: submitSpaceName,
        }) : null,
        dialog && dialog.type === 'rename' ? h(SpaceNameDialog, {
          t, mode: 'rename', initialName: selectedSpace && selectedSpace.kind !== 'generated' ? selectedSpace.name : '',
          onClose: () => setDialog(null), onSubmit: submitSpaceName,
        }) : null,
        dialog && dialog.type === 'deleteSpace' && selectedSpace ? h(ConfirmDialog, {
          t, danger: true,
          title: t('deleteSpaceTitle', { name: selectedSpace.name }),
          body: t('deleteSpaceBody', { count: selectedSpace.count }),
          confirmLabel: t('confirmDeleteSpace'), onClose: () => setDialog(null), onConfirm: confirmDeleteSpace,
        }) : null,
        dialog && dialog.type === 'removeFile' && dialog.file ? h(ConfirmDialog, {
          t, danger: dialog.file.kind === 'upload',
          title: t(dialog.file.kind === 'upload' ? 'deleteFileTitle' : 'removeRecordTitle', { name: dialog.file.name }),
          body: t(dialog.file.kind === 'upload' ? 'deleteFileBody' : 'removeRecordBody'),
          confirmLabel: t(dialog.file.kind === 'upload' ? 'confirmDeleteFile' : 'confirmRemoveRecord'),
          onClose: () => setDialog(null), onConfirm: confirmRemoveFile,
        }) : null,
        h(Toast, { notice }),
      )
    }

    function createPickerStore() {
      let state = { open: false, sessionId: null, selectedSpaceId: 'generated' }
      const listeners = new Set()
      const emit = () => { for (const listener of listeners) listener() }
      return {
        getSnapshot: () => state,
        subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener) } },
        open(sessionId) { state = { ...state, open: true, sessionId }; emit() },
        close() { if (!state.open) return; state = { ...state, open: false, sessionId: null }; emit() },
        setSpace(id) { if (state.selectedSpaceId === id) return; state = { ...state, selectedSpaceId: id }; emit() },
      }
    }

    function usePickerState(store) {
      const [, force] = React.useReducer(value => value + 1, 0)
      useEffect(() => store.subscribe(() => force()), [store])
      return store.getSnapshot()
    }

    function PickerOverlay({ appCtx, store, onAdd }) {
      const state = usePickerState(store)
      const [, forceLocale] = React.useReducer(value => value + 1, 0)
      useEffect(() => appCtx.locale.subscribe(() => forceLocale()), [appCtx])
      const lang = (appCtx.locale.getSnapshot ? appCtx.locale.getSnapshot().active : appCtx.locale.getLocale().active) || 'en'
      const t = appCtx.locale.bind(NS)
      if (!state.open) return null
      return h(PickerDialog, { t, lang, store, state, onAdd })
    }

    function PickerDialog({ t, lang, store, state, onAdd }) {
      const ref = useRef(null)
      const [overview, setOverview] = useState(null)
      const [overviewError, setOverviewError] = useState(false)
      const [spaceId, setSpaceId] = useState(state.selectedSpaceId || 'generated')
      const [query, setQuery] = useState('')
      const [appliedQuery, setAppliedQuery] = useState('')
      const [dateFilter, setDateFilter] = useState({ preset: 'all', from: '', to: '' })
      const [typeGroup, setTypeGroup] = useState(null)
      const [typeCounts, setTypeCounts] = useState(null)
      const [files, setFiles] = useState([])
      const [total, setTotal] = useState(0)
      const [truncated, setTruncated] = useState(false)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState(null)
      const [selected, setSelected] = useState(() => new Map())
      const [busy, setBusy] = useState(false)
      const [addError, setAddError] = useState('')
      const [addProgress, setAddProgress] = useState(null)
      const [tick, setTick] = useState(0)
      const filesSeq = useRef(0)
      const abortRef = useRef(null)
      const dateRange = dateFilterRange(dateFilter)
      const dateRangeKey = dateRange.valid ? `${dateRange.fromMs ?? ''}|${dateRange.toMs ?? ''}` : 'invalid'
      const dateFilterActive = dateFilterIsActive(dateRange)
      const typeFilterActive = typeGroup !== null

      const close = () => { if (!busy) store.close() }
      const cancelAdding = () => { abortRef.current?.abort() }
      const onBackdrop = useTrap(ref, close, close)
      useEffect(() => () => { abortRef.current?.abort() }, [])

      useEffect(() => {
        let alive = true
        apiRequest('/overview').then(data => {
          if (!alive) return
          setOverview(data.overview)
          setOverviewError(false)
        }).catch(() => { if (alive) setOverviewError(true) })
        return () => { alive = false }
      }, [tick])

      useEffect(() => {
        if (!overview) return
        if (!overview.spaces.some(space => space.id === spaceId)) {
          const fallback = overview.spaces[0]?.id || 'generated'
          store.setSpace(fallback)
          setSpaceId(fallback)
          setSelected(new Map())
          setAddError('')
          setQuery('')
          setAppliedQuery('')
          setFiles([])
        }
      }, [overview, spaceId])

      useEffect(() => {
        const timer = window.setTimeout(() => setAppliedQuery(query), 220)
        return () => window.clearTimeout(timer)
      }, [query])

      useEffect(() => {
        const seq = ++filesSeq.current
        let alive = true
        setLoading(true)
        setLoadError(null)
        if (!dateRange.valid) {
          setFiles([])
          setTotal(0)
          setTruncated(false)
          setLoading(false)
          return () => { alive = false }
        }
        const params = listQueryParams(spaceId, appliedQuery, dateRange, 0, 500, typeGroup)
        apiRequest('/files?' + params.toString()).then(data => {
          if (!alive || seq !== filesSeq.current) return
          setFiles(data.files)
          setTotal(data.total)
          setTruncated(data.hasMore === true)
          setTypeCounts(data.typeCounts || null)
          setLoading(false)
        }).catch(error => {
          if (!alive || seq !== filesSeq.current) return
          setLoadError(error)
          setLoading(false)
        })
        return () => { alive = false }
      }, [spaceId, appliedQuery, dateRangeKey, tick, typeGroup])

      function chooseSpace(id) {
        if (id === spaceId || busy) return
        store.setSpace(id)
        setSpaceId(id)
        setSelected(new Map())
        setAddError('')
        setQuery('')
        setAppliedQuery('')
        setFiles([])
      }

      function toggle(file) {
        if (busy) return
        const next = new Map(selected)
        if (next.has(file.id)) {
          next.delete(file.id)
          setSelected(next)
          setAddError('')
          return
        }
        let totalBytes = 0
        for (const item of next.values()) totalBytes += item.size || 0
        if (next.size + 1 > MAX_PICKER_FILES || totalBytes + (file.size || 0) > MAX_PICKER_TOTAL_BYTES) {
          setAddError(limitMessage())
          return
        }
        next.set(file.id, file)
        setSelected(next)
        setAddError('')
      }

      function limitMessage() {
        return t('pickerLimit', { files: MAX_PICKER_FILES, size: formatBytes(MAX_PICKER_TOTAL_BYTES, lang) })
      }

      function selectAllCurrent() {
        if (busy) return
        const next = new Map(selected)
        let totalBytes = 0
        for (const item of next.values()) totalBytes += item.size || 0
        let skipped = false
        for (const file of files) {
          if (file.exists === false || next.has(file.id)) continue
          if (next.size + 1 > MAX_PICKER_FILES || totalBytes + (file.size || 0) > MAX_PICKER_TOTAL_BYTES) {
            skipped = true
            continue
          }
          next.set(file.id, file)
          totalBytes += file.size || 0
        }
        setSelected(next)
        setAddError(skipped ? limitMessage() : '')
      }

      async function addSelected() {
        if (busy || selected.size === 0) return
        let totalBytes = 0
        for (const item of selected.values()) totalBytes += item.size || 0
        if (selected.size > MAX_PICKER_FILES || totalBytes > MAX_PICKER_TOTAL_BYTES) {
          setAddError(limitMessage())
          return
        }
        const controller = new AbortController()
        abortRef.current = controller
        setBusy(true)
        setAddError('')
        setAddProgress({ current: 0, total: selected.size, name: '' })
        try {
          await onAdd(Array.from(selected.values()), {
            signal: controller.signal,
            onProgress: progress => setAddProgress(progress),
          })
          // onAdd closes the picker on success; if a caller didn't, close here.
          store.close()
        } catch (error) {
          setAddError(error && error.code === 'CANCELLED' ? '' : errorText(t, error))
          setBusy(false)
          setAddProgress(null)
        } finally {
          if (abortRef.current === controller) abortRef.current = null
        }
      }

      const spaces = overview ? overview.spaces : []
      const selectedSpace = spaces.find(space => space.id === spaceId)
      const selectedCount = selected.size

      let body
      if (!overview && !overviewError) {
        body = h(Spinner, { label: t('loading') })
      } else if (overviewError && !overview) {
        body = h('div', { className: 'ds-alert', role: 'alert' }, t('pickerLoadFailed'), ' ', h('button', { type: 'button', className: 'ds-inline-btn', onClick: () => setTick(value => value + 1) }, t('retry')))
      } else {
        const spaceList = h('div', { className: 'ds-picker-spaces', role: 'tablist', 'aria-label': t('pickerSpacesLabel') },
          h('p', { className: 'ds-picker-spaces-title' }, t('pickerSpacesLabel')),
          spaces.map(space => h('button', {
            key: space.id, type: 'button', role: 'tab', 'aria-selected': space.id === spaceId,
            className: 'ds-space-btn' + (space.id === spaceId ? ' is-active' : ''), onClick: () => chooseSpace(space.id), disabled: busy,
          },
          h('span', { className: 'ds-space-icon', 'aria-hidden': 'true' }, h(SpaceGlyph, { generated: space.kind === 'generated' })),
          h('span', { className: 'ds-space-copy' },
            h('span', { className: 'ds-space-name' }, space.kind === 'generated' ? t('generatedName') : space.name),
            h('span', { className: 'ds-space-sub' }, space.kind === 'generated' ? t('generatedTag') : t('userTag')),
          ),
          h('span', { className: 'ds-space-count' }, String(space.count)),
          )),
        )

        let listContent
        if (loading) listContent = h(Spinner, { label: t('loading') })
        else if (!dateRange.valid) listContent = h('div', { className: 'ds-empty' }, h('p', null, t('dateRangeInvalid')))
        else if (loadError) listContent = h('div', { className: 'ds-alert is-inline', role: 'alert' }, errorText(t, loadError), ' ', h('button', { type: 'button', className: 'ds-inline-btn', onClick: () => setTick(value => value + 1) }, t('retry')))
        else if (files.length === 0) {
          const extraFilters = dateFilterActive || typeFilterActive
          if (appliedQuery) listContent = h(EmptyState, {
            title: t(extraFilters ? 'filterEmptyTitle' : 'pickerSearchEmpty'),
            body: t(extraFilters ? 'filterEmptyBody' : 'pickerSearchEmptyBody'),
          },
            h('div', { className: 'ds-empty-actions' },
              h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => { setQuery(''); setAppliedQuery('') } }, t('clearSearch')),
              typeFilterActive ? h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setTypeGroup(null) }, t('typeShowAll')) : null,
              dateFilterActive ? h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setDateFilter({ preset: 'all', from: '', to: '' }) }, t('dateAll')) : null,
            ))
          else if (typeFilterActive && dateFilterActive) listContent = h(EmptyState, { title: t('filterEmptyTitle'), body: t('filterEmptyBody') },
            h('div', { className: 'ds-empty-actions' },
              h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setTypeGroup(null) }, t('typeShowAll')),
              h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setDateFilter({ preset: 'all', from: '', to: '' }) }, t('dateAll')),
            ))
          else if (typeFilterActive) listContent = h(EmptyState, { title: t('typeEmptyTitle'), body: t('typeEmptyBody') },
            h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setTypeGroup(null) }, t('typeShowAll')))
          else if (dateFilterActive) listContent = h(EmptyState, { title: t('dateEmptyTitle'), body: t('dateEmptyBody') },
            h('button', { type: 'button', className: 'ds-btn is-sm', onClick: () => setDateFilter({ preset: 'all', from: '', to: '' }) }, t('dateAll')))
          else listContent = h(EmptyState, { title: t('pickerEmpty'), body: t('pickerEmptyHint') })
        } else {
          listContent = groupFilesByType(files).map(group => h('div', {
            key: group.id, className: 'ds-picker-group', role: 'group', 'aria-label': groupLabel(t, group.id),
          },
            h('div', { className: 'ds-picker-group-head' },
              h('span', { className: 'ds-picker-group-title' }, groupLabel(t, group.id)),
              h('span', { className: 'ds-picker-group-count' }, t('groupCount', { count: group.files.length })),
              h('span', { className: 'ds-picker-group-line', 'aria-hidden': 'true' }),
            ),
            group.files.map(file => {
              const checked = selected.has(file.id)
              const missing = file.exists === false
              return h('label', { key: file.id, className: 'ds-picker-row' + (checked ? ' is-selected' : '') + (missing ? ' is-missing' : '') },
                h('input', {
                  type: 'checkbox', checked, disabled: busy || missing,
                  'aria-label': t('pickerSelectFile', { name: file.name }),
                  onChange: () => toggle(file),
                }),
                h('span', { className: 'ds-badge', 'aria-hidden': 'true' }, badgeLabel(file.name)),
                h('span', { className: 'ds-picker-file' },
                  h('span', { className: 'ds-picker-name', title: file.name }, file.name),
                  h('span', { className: 'ds-picker-path', title: file.path }, file.path),
                  h('span', { className: 'ds-picker-submeta' },
                    h('span', null, formatBytes(file.size, lang)),
                    h('span', null, formatDateTime(file.mtimeMs, lang)),
                    file.kind === 'upload' ? h('span', null, t('userTag')) : h('span', null, sourceLabel(t, file.source)),
                    missing ? h('span', { className: 'ds-tag is-missing' }, t('missing')) : null,
                  ),
                ),
              )
            }),
          ))
        }

        const toolbar = h('div', { className: 'ds-picker-toolbar' },
          h('div', { className: 'ds-search-box' },
            h('input', {
              className: 'ds-input', type: 'search', value: query, placeholder: t('pickerSearchPlaceholder'),
              'aria-label': t('pickerSearchPlaceholder'), disabled: busy, 'data-modal-autofocus': true,
              autoFocus: true,
              onChange: event => setQuery(event.target.value),
            }),
          ),
          h('div', { className: 'ds-picker-toolbar-actions' },
            h('button', { type: 'button', className: 'ds-inline-btn', disabled: busy || loading || files.length === 0, onClick: selectAllCurrent }, t('pickerSelectAll')),
            h('button', { type: 'button', className: 'ds-inline-btn', disabled: busy || selectedCount === 0, onClick: () => { setSelected(new Map()); setAddError('') } }, t('pickerClearSelection')),
          ),
        )

        body = h(React.Fragment, null,
          spaceList,
          h('div', { className: 'ds-picker-main' },
            h(TypeTabs, { t, value: typeGroup, counts: typeCounts, onChange: setTypeGroup, disabled: busy, compact: true }),
            toolbar,
            h(DateFilterBar, { t, value: dateFilter, onChange: setDateFilter, compact: true }),
            addError ? h('div', { className: 'ds-picker-message is-error', role: 'alert', style: { marginTop: '8px' } }, addError) : null,
            truncated ? h('p', { className: 'ds-picker-message', style: { marginTop: '8px' } }, t('pickerTruncated', { shown: files.length, total })) : null,
            h('div', { className: 'ds-picker-scroll', role: 'group', 'aria-label': selectedSpace ? (selectedSpace.kind === 'generated' ? t('generatedName') : selectedSpace.name) : t('pickerTitle') }, listContent),
          ),
        )
      }

      return h('div', { className: 'ds-picker-backdrop', onMouseDown: onBackdrop },
        h('style', null, CSS),
        h('section', { ref, className: 'ds-picker-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ds-picker-title', 'aria-busy': busy ? 'true' : undefined, tabIndex: -1 },
          h('div', { className: 'ds-picker-head' },
            h('div', { className: 'ds-picker-heading' },
              h('h2', { id: 'ds-picker-title' }, t('pickerTitle')),
              h('p', null, t('pickerSubtitle')),
            ),
            h('button', { type: 'button', className: 'ds-picker-close', 'aria-label': t('close'), onClick: close, disabled: busy }, '×'),
          ),
          h('div', { className: 'ds-picker-body' }, body),
          h('div', { className: 'ds-picker-foot' },
            h('span', { className: 'ds-toolbar-note', style: { marginLeft: 0 }, role: 'status' },
              busy
                ? (addProgress && addProgress.current > 0 ? t('pickerAddingFile', addProgress) : t('pickerAdding'))
                : t('pickerSelectedCount', { count: selectedCount }),
            ),
            h('span', { className: 'ds-picker-spacer' }),
            h('button', { type: 'button', className: 'ds-btn', onClick: busy ? cancelAdding : close }, t('cancel')),
            h('button', { type: 'button', className: 'ds-btn is-primary', disabled: busy || selectedCount === 0, onClick: addSelected }, busy ? t('pickerAdding') : t('pickerAdd')),
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        registerLinks(ctx)
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh: STRINGS.zh, en: STRINGS.en }), 'data-space: UI dictionaries')
        const picker = createPickerStore()

        function SidebarPanelIcon({ size = 18 }) {
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, focusable: false },
            h('path', { d: 'M3.5 8.2c0-1.4 1.1-2.5 2.5-2.5h4c.7 0 1.4.3 1.9.8l1.2 1.2c.4.4 1 .6 1.6.6h4.3c1.4 0 2.5 1.1 2.5 2.5v7c0 1.4-1.1 2.5-2.5 2.5H6c-1.4 0-2.5-1.1-2.5-2.5v-9.6Z', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round' }),
            h('path', { d: 'M3.5 10h17M8 13.3h5.5M8 16.3h3.5', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
          )
        }

        function SpaceCommandIcon({ size = 14 }) {
          return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true, focusable: false },
            h('path', { d: 'M2.8 6.3c0-1 .8-1.8 1.8-1.8h3.3c.6 0 1.1.2 1.5.6l1 1c.3.3.8.5 1.2.5h4.8c1 0 1.8.8 1.8 1.8v6.1c0 1-.8 1.8-1.8 1.8H4.6c-1 0-1.8-.8-1.8-1.8V6.3Z', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' }),
            h('path', { d: 'M2.8 7.6h14.4', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
          )
        }

        function ReadSpacePage(props) {
          return h(DataSpacePage, { ...props, appCtx: ctx })
        }

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, ReadSpacePage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 6, label: () => t('nav'),
        }, SidebarPanelIcon))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'data-space-picker', order: 120,
        }, function DataSpacePickerOverlay() {
          return h(PickerOverlay, { appCtx: ctx, store: picker, onAdd: addFilesToCurrentChat })
        }))

        async function addFilesToCurrentChat(entries, control = {}) {
          const cancelled = () => {
            const error = new Error('Cancelled')
            error.code = 'CANCELLED'
            return error
          }
          const checkAborted = () => {
            if (control && control.signal && control.signal.aborted) throw cancelled()
          }
          const sessionId = picker.getSnapshot().sessionId
          const sessions = ctx.get('sessions')
          const conversation = ctx.get('conversation')
          if (typeof sessionId !== 'string' || !sessions || !conversation) {
            const error = new Error(t('sessionUnavailable')); error.code = 'SESSION_UNAVAILABLE'; throw error
          }
          const binding = sessions.binding(sessionId)
          if (!binding || !conversation.input || typeof conversation.input.for !== 'function'
            || typeof conversation.createDrafts !== 'function') {
            const error = new Error(t('sessionUnavailable')); error.code = 'SESSION_UNAVAILABLE'; throw error
          }
          const input = conversation.input.for(binding.ctx)
          const snapshot = binding.session.getSnapshot()
          const phase = input.state.getSnapshot().phase
          if (snapshot.removed || snapshot.subagent !== null || phase === 'adjudicating' || phase === 'submitting' || phase === 'sending') {
            const error = new Error(t('pickerAddFailed')); error.code = 'SESSION_UNAVAILABLE'; throw error
          }
          if (!entries || entries.length === 0) return
          const files = []
          for (let index = 0; index < entries.length; index += 1) {
            const entry = entries[index]
            checkAborted()
            try { control.onProgress?.({ current: index + 1, total: entries.length, name: entry.name }) } catch { /* UI progress is best-effort */ }
            let response
            try {
              response = await fetch(API + '/file?id=' + encodeURIComponent(entry.id), {
                credentials: 'same-origin', cache: 'no-store',
                ...(control.signal ? { signal: control.signal } : {}),
              })
            } catch {
              if (control.signal && control.signal.aborted) throw cancelled()
              const error = new Error(t('errNetwork')); error.code = 'NETWORK_ERROR'; throw error
            }
            if (!response.ok) {
              let info = null
              try { info = (await response.json()).error } catch { /* no body */ }
              const error = new Error((info && info.message) || response.statusText || 'Download failed')
              error.code = (info && info.code) || 'HTTP_' + response.status
              throw error
            }
            const blob = await response.blob()
            checkAborted()
            files.push(new File([blob], entry.name, { type: entry.mimeType || 'application/octet-stream', lastModified: entry.mtimeMs || Date.now() }))
          }
          checkAborted()
          const drafts = conversation.createDrafts(sessionId, files, true)
          let accepted = false
          try { accepted = input.addAttachments(drafts.map(draft => draft.id)) } catch { accepted = false }
          if (!accepted) {
            try { conversation.releaseDraftAttachments(drafts) } catch { /* ignore cleanup errors */ }
            const error = new Error(t('pickerAddFailed')); error.code = 'SESSION_UNAVAILABLE'; throw error
          }
          try { input.focus() } catch { /* focus is best-effort */ }
          try { input.notify('info', t('pickerAdded', { count: drafts.length })) } catch { /* notice is best-effort */ }
          picker.close()
        }

        ctx.inject(['commandUi', 'sessions', 'conversation'], scope => {
          const commandUi = scope.get('commandUi')
          const sessions = scope.get('sessions')
          const conversation = scope.get('conversation')
          if (!commandUi || !sessions || !conversation) return
          const available = session => {
            try {
              const binding = sessions.binding(session.sessionId)
              if (!binding) return false
              const snapshot = binding.session.getSnapshot()
              if (snapshot.removed || snapshot.subagent !== null) return false
              if (!conversation.input || typeof conversation.input.for !== 'function') return false
              const input = conversation.input.for(binding.ctx)
              const phase = input.state.getSnapshot().phase
              return phase !== 'adjudicating' && phase !== 'submitting' && phase !== 'sending'
            } catch { return false }
          }
          scope.effect(() => commandUi.register({
            name: 'data-space',
            label: () => t('commandLabel'),
            description: () => t('commandDescription'),
            icon: SpaceCommandIcon,
            available,
            ui: { kind: 'action', run: session => { picker.open(session.sessionId) } },
          }), 'data-space: + menu entry')
        })
      },
    }
  },
})
