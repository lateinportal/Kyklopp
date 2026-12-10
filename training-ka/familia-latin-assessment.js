// Bounded Latin answer checking for the supplied Familia Romana questions.
// It compares all accepted formulations, keeping Latin prepositional groups intact.
export function assessFamiliaLatin(value,field){
 const plain=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/χ/g,'x');
 const written=s=>String(s||'').normalize('NFC').toLowerCase().replace(/χ/g,'x');
 const words=s=>[...String(s||'').matchAll(/[\p{L}\p{N}]+/gu)].map(m=>({text:m[0],key:plain(m[0]),start:m.index,end:m.index+m[0].length}));
 const actual=words(value),variants=field.variants||[field.main],issues=[];
 const first=actual[0],needsCapital=!!first&&/^\p{Ll}/u.test(first.text)&&!(first.key==='x'&&variants.some(v=>words(v)[0]?.key==='x'));
 const capitalIssue=()=>({code:'Orth',start:first.start,end:first.end,weight:0,hint:'Schreibe den Satzanfang groß.',expected:/^[ivxlcdm]+$/iu.test(first.text)?first.text.toUpperCase():first.text[0].toUpperCase()+first.text.slice(1)});
 const addCapital=()=>{if(!needsCapital)return;const existing=issues.find(i=>i.code==='Orth'&&i.start===first.start);if(existing)existing.hint+=' Schreibe außerdem den Satzanfang groß.';else issues.push(capitalIssue());};
 const introduction=String(value).match(/^\s*n[oō]n\s*,\s*/iu);
 if(introduction){const offset=introduction[0].length,rest=assessFamiliaLatin(String(value).slice(offset),field);return{...rest,verdict:rest.verdict==='incorrect'?'incorrect':'warning',issues:[{code:'St',start:first.start,end:first.end,weight:.25,strike:true,hint:'Beginne die Antwort in dieser Übung direkt mit dem Satz, ohne einleitendes Nōn.'},...rest.issues.map(i=>({...i,start:i.start+offset,end:i.end+offset,ranges:i.ranges?.map(r=>({...r,start:r.start+offset,end:r.end+offset})),order:i.order?.map(r=>({...r,start:r.start+offset,end:r.end+offset}))}))],note:'Beginne die Antwort direkt mit dem Satz.'};}
 const exact=variants.find(v=>words(v).map(w=>written(w.text)).join(' ')===actual.map(w=>written(w.text)).join(' '));
 if(exact){addCapital();return {verdict:needsCapital?'warning':'correct',reference:exact,issues};}
 const rowDistance=(a,b)=>{let r=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,r[j]+1,r[j-1]+(a[i-1]===b[j-1]?0:1));r=n;}return r[b.length];};
 const ordered=[...variants].sort((a,b)=>rowDistance(actual.map(w=>w.key),words(a).map(w=>w.key))-rowDistance(actual.map(w=>w.key),words(b).map(w=>w.key)));
 const reference=ordered[0]||field.main||'',expected=words(reference);
 const shortNote=actual.length>=2&&actual.length<Math.min(...variants.map(v=>words(v).length))?'Die Musterformulierung enthält mehr Wörter. Prüfe, ob etwas fehlt.':'';
 const add=(code,token,hint,extra={})=>issues.push({code,start:token?.start??String(value).length,end:token?.end??String(value).length,weight:['Orth','A'].includes(code)?0:['St'].includes(code)?.25:.5,hint,...extra});
 if(!actual.length){add('L',null,'Die Antwort fehlt.',{weight:1,expected:reference});return{verdict:'incorrect',reference,issues};}
 const equalKeys=actual.length===expected.length&&actual.every((w,i)=>w.key===expected[i].key);
 if(equalKeys){for(let i=0;i<actual.length;i++)if(written(actual[i].text)!==written(expected[i].text))add('Orth',actual[i],'Prüfe die Makronzeichen.',{expected:expected[i].text});addCapital();return{verdict:'warning',reference,issues};}
 const nounFamilies=[['roma','romam','romae'],['italia','italiam','italiae'],['europa','europam','europae'],['asia','asiam','asiae'],['africa','africam','africae'],['graecia','graeciam','graeciae'],['creta','cretam','cretae'],['sparta','spartam','spartae']];
 const morphology={};for(const forms of nounFamilies)forms.forEach((f,i)=>morphology[f]={family:forms[0],case:i===0?'nom/abl':i===1?'acc':'gen/dat/loc',num:'sg',gen:'f'});
 for(const [stem,gen]of [['insul','f'],['litter','f']])for(const [ending,c,n]of [['a','nom/abl','sg'],['am','acc','sg'],['ae','nom','pl'],['as','acc','pl'],['is','dat/abl','pl'],['arum','gen','pl']])morphology[stem+ending]={family:stem,case:c,num:n,gen};
 for(const [stem,gen]of [['oppid','n'],['fluvi','m'],['numer','m']])for(const [ending,c,n]of [[gen==='n'?'um':'us','nom','sg'],[gen==='n'?'a':'i','nom','pl'],['um','acc','sg'],['os','acc','pl'],['o','dat/abl','sg'],['is','dat/abl','pl'],['orum','gen','pl']])morphology[stem+ending]={family:stem,case:c,num:n,gen};
 morphology.oppidus={family:'oppid',case:'nom',num:'sg',gen:'m'};morphology.oppidi={family:'oppid',case:'nom',num:'pl',gen:'m'};
 for(const stem of ['magn','parv','latin','graec','sol','pulchr','prob','improb','bon','mal','irat','fess','long','activ','passiv','inimic','mortu','viv','nigr','ceter','crass','human','san','rubr','alt','roman','calid','frigid','clar','obscur','nud','sinistr','dextr','tot','togat','apert','claus','sever','doct','stult','industri','cert','incert','rect','prav','foed','rar','vari','secund','tranquill','turbid','beat','valid','mund','candid','pallid','integr','aegrot','cruent','parvul','alien','pulsat','verberat','inclus','futur','scriptur','graec','parat','liber','temerari','necessari','necat','profect','secut','sever','inhuman','gravid','sicc','angust','trist','eiect','felic','avar','cupid','scelest','ebri','clement','argente','egregi','advers','mutu','glorios','propri','appellativ','positiv','comparativ','superlativ','accusativ','ablativ'])for(const [ending,c,n,g]of [['us','nom','sg','m'],['a','nom/abl','sg','f'],['um','nom/acc','sg','n'],['ae','nom','pl','f'],['i','nom','pl','m'],['am','acc','sg','f'],['as','acc','pl','f'],['os','acc','pl','m'],['o','dat/abl','sg','m'],['is','dat/abl','pl','any']])morphology[stem+ending]={family:stem,case:c,num:n,gen:g,adjective:true};
 // Vocabulary introduced in Familia Romana chapters II–XVIII.
 for(const stem of ['puell','ancill','domin','femin','pecuni','aemili','iuli','syr','deli','vill','ros','fenestr','amic','famili','lydi','vi','lectic','gemm','margarit','tabern','lacrim','herb','umbr','silv','terr','aquil','besti','al','anim','aur','lingu','ven','provinci','hast','patri','germani','galli','lun','stell','hor','kalend','tog','tunic','tabul','ianu','sell','virg','or','chart','epistul','materi','syllab','cun','column','caten','tabell','penn','vine','cen','culin','copi','ariadn','paeninsul','icari'])for(const [ending,c,n]of [['a','nom/abl','sg'],['am','acc','sg'],['ae','gen/dat','sg'],['as','acc','pl'],['arum','gen','pl'],['is','dat/abl','pl']])if(!morphology[stem+ending])morphology[stem+ending]={family:stem,case:c,num:n,gen:'f'};
 for(const stem of ['marc','quint','iuli','med','dav','serv','domin','saccul','numm','hort','equ','sacc','fili','leandr','albin','ocul','anul','digit','sesterti','camp','riv','lup','nid','pull','ram','mercuri','neptun','nunti','ocean','medic','cultr','avuncul','gladi','german','gall','aemili','ann','ian','stil','discipul','diodor','sext','tit','denari','lud','libr','calam','loc','vent','marit','porc','tabellari','vulcan','fabr','labyrinth','minotaur','daedal','icar','romul','colon','agricol','corneli','oront','pompei','tibull','coc','lect','ministr','delphin','agn','taur','aege'])for(const [ending,c,n]of [['us','nom','sg'],['um','acc','sg'],['i','gen','sg'],['o','dat/abl','sg'],['e','voc','sg'],['os','acc','pl'],['orum','gen','pl'],['is','dat/abl','pl']])morphology[stem+ending]={family:stem,case:c,num:n,gen:'m'};
 for(const [text,c,n]of [['puer','nom','sg'],['puerum','acc','sg'],['pueri','gen','sg'],['puero','dat/abl','sg'],['pueros','acc','pl'],['puerorum','gen','pl']])morphology[text]={family:'puer',case:c,num:n,gen:'m'};
 for(const stem of ['atri','impluvi','peristyl','cubicul','tuscul','bacul','ornament','preti','oscul','pir','vestigi','foli','ov','cerebr','bracchi','pocul','imperi','scut','pil','castr','vall','vestiment','terg','respons','vocabul','tect','sign','offici','lign','fact','aedifici','negoti','frument','pabul','oti','fret','pericul','lucr','benefici','stipendi','balne','triclini','argent','fil','auxili','sax'])for(const [ending,c,n]of [['um','nom/acc','sg'],['i','gen/loc','sg'],['o','dat/abl','sg'],['a','nom/acc','pl'],['orum','gen','pl'],['is','dat/abl','pl']])morphology[stem+ending]={family:stem,case:c,num:n,gen:'n'};
 for(const [text,c,n]of [['vir','nom','sg'],['virum','acc','sg'],['viro','dat/abl','sg'],['viri','gen','sg'],['viros','acc','pl'],['virorum','gen','pl'],['viris','dat/abl','pl']])morphology[text]={family:'vir',case:c,num:n,gen:'m'};
 for(const [forms,gen]of [
 [['pastor','pastorem','pastoris','pastori','pastore','pastores','pastorum','pastoribus'],'m'],
 [['canis','canem','canis','cani','cane','canes','canum','canibus'],'m'],
 [['ovis','ovem','ovis','ovi','ove','oves','ovium','ovibus'],'f'],
 [['arbor','arborem','arboris','arbori','arbore','arbores','arborum','arboribus'],'f'],
 [['collis','collem','collis','colli','colle','colles','collium','collibus'],'m'],
 [['panis','panem','panis','pani','pane','panes','panum','panibus'],'m'],
 [['sol','solem','solis','soli','sole','soles','solum','solibus'],'m'],
 [['mons','montem','montis','monti','monte','montes','montium','montibus'],'m'],
 [['vallis','vallem','vallis','valli','valle','valles','vallium','vallibus'],'f'],
 [['homo','hominem','hominis','homini','homine','homines','hominum','hominibus'],'m'],
 [['piscis','piscem','piscis','pisci','pisce','pisces','piscium','piscibus'],'m'],
 [['avis','avem','avis','avi','ave','aves','avium','avibus'],'f'],
 [['pes','pedem','pedis','pedi','pede','pedes','pedum','pedibus'],'m'],
 [['pulmo','pulmonem','pulmonis','pulmoni','pulmone','pulmones','pulmonum','pulmonibus'],'m'],
 [['vox','vocem','vocis','voci','voce','voces','vocum','vocibus'],'f'],
 [['leo','leonem','leonis','leoni','leone','leones','leonum','leonibus'],'m'],

 [['frons','frontem','frontis','fronti','fronte','frontes','frontium','frontibus'],'f'],
 [['venter','ventrem','ventris','ventri','ventre','ventres','ventrum','ventribus'],'m'],
 [['corpus','corpus','corporis','corpori','corpore','corpora','corporum','corporibus'],'n'],
 [['caput','caput','capitis','capiti','capite','capita','capitum','capitibus'],'n'],
 [['pectus','pectus','pectoris','pectori','pectore','pectora','pectorum','pectoribus'],'n'],
 [['cor','cor','cordis','cordi','corde','corda','cordium','cordibus'],'n'],
 [['os','os','oris','ori','ore','ora','orum','oribus'],'n'],
 [['auris','aurem','auris','auri','aure','aures','aurium','auribus'],'f'],
 [['dens','dentem','dentis','denti','dente','dentes','dentium','dentibus'],'m'],
 [['frater','fratrem','fratris','fratri','fratre','fratres','fratrum','fratribus'],'m'],
 [['soror','sororem','sororis','sorori','sorore','sorores','sororum','sororibus'],'f'],
 [['nomen','nomen','nominis','nomini','nomine','nomina','nominum','nominibus'],'n'],
 [['miles','militem','militis','militi','milite','milites','militum','militibus'],'m'],
 [['hostis','hostem','hostis','hosti','hoste','hostes','hostium','hostibus'],'m'],
 [['flumen','flumen','fluminis','flumini','flumine','flumina','fluminum','fluminibus'],'n'],

 [['mensis','mensem','mensis','mensi','mense','menses','mensium','mensibus'],'m'],
 [['tempus','tempus','temporis','tempori','tempore','tempora','temporum','temporibus'],'n'],
 [['lux','lucem','lucis','luci','luce','luces','lucum','lucibus'],'f'],
 [['hiems','hiemem','hiemis','hiemi','hieme','hiemes','hiemum','hiemibus'],'f'],
 [['imber','imbrem','imbris','imbri','imbre','imbres','imbrium','imbribus'],'m'],
 [['nix','nivem','nivis','nivi','nive','nives','nivium','nivibus'],'f'],


 [['navis','navem','navis','navi','nave','naves','navium','navibus'],'f'],
 [['merx','mercem','mercis','merci','merce','merces','mercium','mercibus'],'f'],
 [['tempestas','tempestatem','tempestatis','tempestati','tempestate','tempestates','tempestatum','tempestatibus'],'f'],
 [['gubernator','gubernatorem','gubernatoris','gubernatori','gubernatore','gubernatores','gubernatorum','gubernatoribus'],'m'],
 [['magister','magistrum','magistri','magistro','magistro','magistri','magistrorum','magistris'],'m'],
 [['oratio','orationem','orationis','orationi','oratione','orationes','orationum','orationibus'],'f'],
 [['coniugatio','coniugationem','coniugationis','coniugationi','coniugatione','coniugationes','coniugationum','coniugationibus'],'f'],
 [['interiectio','interiectionem','interiectionis','interiectioni','interiectione','interiectiones','interiectionum','interiectionibus'],'f'],
 [['classis','classem','classis','classi','classe','classes','classium','classibus'],'f'],
 [['legio','legionem','legionis','legioni','legione','legiones','legionum','legionibus'],'f'],
 [['ordo','ordinem','ordinis','ordini','ordine','ordines','ordinum','ordinibus'],'m'],
 [['hospes','hospitem','hospitis','hospiti','hospite','hospites','hospitum','hospitibus'],'m'],
 [['iter','iter','itineris','itineri','itinere','itinera','itinerum','itineribus'],'n'],
 [['ager','agrum','agri','agro','agro','agri','agrorum','agris'],'m'],
 [['pecus','pecus','pecoris','pecori','pecore','pecora','pecorum','pecoribus'],'n'],
 [['salus','salutem','salutis','saluti','salute','salutes','salutum','salutibus'],'f'],
 [['praedo','praedonem','praedonis','praedoni','praedone','praedones','praedonum','praedonibus'],'m'],
 [['rex','regem','regis','regi','rege','reges','regum','regibus'],'m'],
 [['civis','civem','civis','civi','cive','cives','civium','civibus'],'any'],
 [['nex','necem','necis','neci','nece','neces','necium','necibus'],'f'],
 [['mors','mortem','mortis','morti','morte','mortes','mortium','mortibus'],'f'],
 [['ars','artem','artis','arti','arte','artes','artium','artibus'],'f'],
 [['carcer','carcerem','carceris','carceri','carcere','carceres','carcerum','carceribus'],'m'],
 [['libertas','libertatem','libertatis','libertati','libertate','libertates','libertatum','libertatibus'],'f'],
 [['mare','mare','maris','mari','mari','maria','marium','maribus'],'n'],
 [['infans','infantem','infantis','infanti','infante','infantes','infantium','infantibus'],'any'],
 [['mater','matrem','matris','matri','matre','matres','matrum','matribus'],'f'],
 [['pater','patrem','patris','patri','patre','patres','patrum','patribus'],'m'],
 [['uxor','uxorem','uxoris','uxori','uxore','uxores','uxorum','uxoribus'],'f'],
 [['coniunx','coniugem','coniugis','coniugi','coniuge','coniuges','coniugum','coniugibus'],'any'],
 [['imago','imaginem','imaginis','imagini','imagine','imagines','imaginum','imaginibus'],'f'],
 [['ianitor','ianitorem','ianitoris','ianitori','ianitore','ianitores','ianitorum','ianitoribus'],'m'],
 [['dolor','dolorem','doloris','dolori','dolore','dolores','dolorum','doloribus'],'m'],
 [['pudor','pudorem','pudoris','pudori','pudore','pudores','pudorum','pudoribus'],'m'],
 [['merces','mercedem','mercedis','mercedi','mercede','mercedes','mercedum','mercedibus'],'f'],
 [['mercator','mercatorem','mercatoris','mercatori','mercatore','mercatores','mercatorum','mercatoribus'],'m']
 ])forms.forEach((text,i)=>{const entry={family:forms[0],case:['nom','acc','gen','dat','abl','nom/acc','gen','dat/abl'][i],num:i<5?'sg':'pl',gen};if(morphology[text]?.family===entry.family&&morphology[text].num===entry.num)entry.case=morphology[text].case+'/'+entry.case;morphology[text]=entry;});
 for(const [text,c,n]of [['deus','nom','sg'],['deum','acc','sg'],['dei','nom','pl'],['deos','acc','pl'],['deorum','gen','pl'],['deis','dat/abl','pl']])morphology[text]={family:'deus',case:c,num:n,gen:'m'};
 for(const stem of ['grav','tenu','fort'])for(const [ending,c,n,g]of [['is','nom/gen','sg','any'],['em','acc','sg','any'],['i','dat/abl','sg','any'],['e','nom/acc','sg','n'],['es','nom/acc','pl','any'],['ia','nom/acc','pl','n'],['ium','gen','pl','any'],['ibus','dat/abl','pl','any']])morphology[stem+ending]={family:stem,case:c,num:n,gen:g,adjective:true};
 for(const stem of ['grav','long','crass'])for(const [ending,c,n,g]of [['ior','nom','sg','any'],['iorem','acc','sg','any'],['ioris','gen','sg','any'],['iori','dat','sg','any'],['iore','abl','sg','any'],['ius','nom/acc','sg','n'],['iores','nom/acc','pl','any'],['iora','nom/acc','pl','n']])morphology[stem+ending]={family:stem,case:c,num:n,gen:g,adjective:true};
 for(const [text,c]of [['manus','nom/gen'],['manum','acc'],['manui','dat'],['manu','abl']])morphology[text]={family:'manus',case:c,num:'sg',gen:'f'};
 for(const [nom,stem]of [['dormiens','dormient'],['aperiens','aperient'],['stans','stant'],['frigens','frigent'],['intrans','intrant'],['discedens','discedent'],['valens','valent'],['dolens','dolent'],['natans','natant'],['canens','canent']]){morphology[nom]={family:stem,case:'nom',num:'sg',gen:'any',adjective:true};for(const [ending,c,n,g]of [['em','acc','sg','any'],['is','gen','sg','any'],['i','dat/abl','sg','any'],['e','abl','sg','any'],['es','nom/acc','pl','any'],['ia','nom/acc','pl','n'],['ium','gen','pl','any'],['ibus','dat/abl','pl','any']])morphology[stem+ending]={family:stem,case:c,num:n,gen:g,adjective:true};}
 for(const stem of ['calid','frigid','brev','long','lat','clar'])for(const [ending,c,n,g]of [['issimus','nom','sg','m'],['issima','nom/abl','sg','f'],['issimum','nom/acc','sg','n'],['issimi','nom','pl','m'],['issimae','nom','pl','f'],['issimos','acc','pl','m'],['issimas','acc','pl','f'],['issimo','dat/abl','sg','m'],['issimis','dat/abl','pl','any']])morphology[stem+ending]={family:stem,case:c,num:n,gen:g,adjective:true};
 const verbs={};for(const [singular,plural,imperative]of [['pulsat','pulsant','pulsa'],['cantat','cantant','canta'],['plorat','plorant','plora'],['ridet','rident','ride'],['audit','audiunt','audi'],['venit','veniunt','veni'],['vocat','vocant','voca'],['interrogat','interrogant','interroga'],['respondet','respondent','responde'],['dormit','dormiunt','dormi'],['verberat','verberant','verbera'],['videt','vident','vide'],['imperat','imperant','impera'],['salutat','salutant','saluta'],['tacet','tacent','tace'],['habet','habent','habe'],['ponit','ponunt','pone'],['paret','parent','pare'],['sumit','sumunt','sume'],['discedit','discedunt','discede'],['numerat','numerant','numera'],['habitat','habitant','habita'],['amat','amant','ama'],['carpit','carpunt','carpe'],['delectat','delectant','delecta'],['portat','portant','porta'],['timet','timent','time'],['ambulat','ambulant','ambula'],['vehit','vehunt','vehe'],['it','eunt','i'],['dat','dant','da'],['accipit','accipiunt','accipe'],['aperit','aperiunt','aperi'],['claudit','claudunt','claude'],['exspectat','exspectant','exspecta'],['advenit','adveniunt','adveni'],['adit','adeunt','adi'],['currit','currunt','curre'],['lacrimat','lacrimant','lacrima'],['tenet','tenent','tene'],['exit','exeunt','exi'],['inest','insunt','ines'],['vendit','vendunt','vende'],['emit','emunt','eme'],['consistit','consistunt','consiste'],['constat','constant','consta'],['convenit','conveniunt','conveni'],['aspicit','aspiciunt','aspice'],['abit','abeunt','abi'],['monstrat','monstrant','monstra'],['lucet','lucent','luce'],['ducit','ducunt','duc'],['relinquit','relinquunt','relinque'],['petit','petunt','pete'],['quaerit','quaerunt','quaere'],['accurrit','accurrunt','accurre'],['natat','natant','nata'],['volat','volant','vola'],['movet','movent','move'],['spirat','spirant','spira'],['vivit','vivunt','vive'],['canit','canunt','cane'],['cadit','cadunt','cade'],['clamat','clamant','clama'],['parit','pariunt','pare'],['ascendit','ascendunt','ascende'],['sustinet','sustinent','sustine'],['capit','capiunt','cape'],['iacet','iacent','iace'],['iacit','iaciunt','iace'],['dicit','dicunt','dic'],['ostendit','ostendunt','ostende'],['iubet','iubent','iube'],['gaudet','gaudent','gaude'],['arcessit','arcessunt','arcesse'],['apponit','apponunt','appone'],['tangit','tangunt','tange'],['sentit','sentiunt','senti'],['dolet','dolent','dole'],['militat','militant','milita'],['pugnat','pugnant','pugna'],['fert','ferunt','fer'],['dividit','dividunt','divide'],['defendit','defendunt','defende'],['fugit','fugiunt','fuge'],['facit','faciunt','fac'],['incolit','incolunt','incole'],['expugnat','expugnant','expugna'],['illustrat','illustrant','illustra'],['nominat','nominant','nomina'],['incipit','incipiunt','incipe'],['operit','operiunt','operi'],['excitat','excitant','excita'],['affert','afferunt','affer'],['surgit','surgunt','surge'],['lavat','lavant','lava'],['poscit','poscunt','posce'],['induit','induunt','indue'],['vigilat','vigilant','vigila'],['valet','valent','vale'],['aegrotat','aegrotant','aegrota'],['friget','frigent','frige'],['gerit','gerunt','gere']]){verbs[singular]={family:singular,num:'sg',mode:'ind'};verbs[plural]={family:singular,num:'pl',mode:'ind'};verbs[imperative]={family:singular,num:'sg',mode:'imp'};}
 for(const [active,singular,plural]of [['operit','operitur','operiuntur'],['illustrat','illustratur','illustrantur'],['nominat','nominatur','nominantur'],['arcessit','arcessitur','arcessuntur'],['portat','portatur','portantur'],['timet','timetur','timentur'],['vocat','vocatur','vocantur'],['audit','auditur','audiuntur'],['salutat','salutatur','salutantur'],['amat','amatur','amantur'],['vehit','vehitur','vehuntur']]){verbs[singular]={family:active,num:'sg',mode:'ind',voice:'pass'};verbs[plural]={family:active,num:'pl',mode:'ind',voice:'pass'};}
 for(const [infinitive,finite,voice]of [['volare','volat'],['natare','natat'],['ambulare','ambulat'],['movere','movet'],['spirare','spirat'],['vivere','vivit'],['videre','videt'],['videri','videt','pass'],['numerare','numerat'],['numerari','numerat','pass'],['emi','emit','pass'],['canere','canit'],['cadere','cadit'],['clamare','clamat'],['poni','ponit','pass'],['aperiri','aperit','pass'],['capere','capit'],['sustinere','sustinet'],['iacere','iacet'],['iaci','iacit','pass'],['dormire','dormit'],['ostendere','ostendit'],['dolere','dolet'],['tenere','tenet'],['sumere','sumit'],['expugnare','expugnat']])verbs[infinitive]={family:finite,num:'any',mode:'inf',voice:voice||'act'};
 verbs.potest={family:'posse',num:'sg',mode:'ind'};verbs.possunt={family:'posse',num:'pl',mode:'ind'};
 // Full present-tense persons introduced in chapters XV–XVIII.
 function present(stem,conjugation){const endings=conjugation===1?['o','as','at','amus','atis','ant']:conjugation===2?['eo','es','et','emus','etis','ent']:conjugation===4?['io','is','it','imus','itis','iunt']:['o','is','it','imus','itis','unt'],passive=conjugation===1?['or','aris','atur','amur','amini','antur']:conjugation===2?['eor','eris','etur','emur','emini','entur']:conjugation===4?['ior','iris','itur','imur','imini','iuntur']:['or','eris','itur','imur','imini','untur'],family=stem+endings[2];for(let i=0;i<6;i++){verbs[stem+endings[i]]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'ind'};verbs[stem+passive[i]]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'ind',voice:'pass'};}}
 for(const stem of ['puls','laud','interrog','recit','clam','am','numer','pugn','serv','iact','invoc','gubern','cogit','turb','nomin','signific'])present(stem,1);
 for(const stem of ['hab','respond','doc','del'])present(stem,2);
 for(const stem of ['reprehend','leg','scrib','disc','corrig','add','desin','metu','merg','vert','iung','conscend','influ'])present(stem,3);
 for(const stem of ['aud','ven','dorm','aper','sc','nesc','haur'])present(stem,4);
 for(const forms of [
 ['vereor','vereris','veretur','veremur','veremini','verentur'],
 ['opperior','opperiris','opperitur','opperimur','opperimini','opperiuntur'],
 ['proficiscor','proficisceris','proficiscitur','proficiscimur','proficiscimini','proficiscuntur'],
 ['sequor','sequeris','sequitur','sequimur','sequimini','sequuntur'],
 ['loquor','loqueris','loquitur','loquimur','loquimini','loquuntur'],
 ['intueor','intueris','intuetur','intuemur','intuemini','intuentur'],
 ['orior','oriris','oritur','orimur','orimini','oriuntur'],
 ['labor','laberis','labitur','labimur','labimini','labuntur'],
 ['consolor','consolaris','consolatur','consolamur','consolamini','consolantur'],
 ['laetor','laetaris','laetatur','laetamur','laetamini','laetantur'],
 ['egredior','egrederis','egreditur','egredimur','egredimini','egrediuntur']
 ])forms.forEach((text,i)=>verbs[text]={family:forms[2],num:i<3?'sg':'pl',person:i%3+1,mode:'ind',voice:'act'});
 // Imperfect, future, perfect and pluperfect forms introduced in XIX–XXIV.
 const tenseParadigms=[
 ['flect',3,'flex'],['desider',1,'desiderav'],['defend',3,'defend'],['pun',4,'puniv'],['aedific',1,'aedificav'],['serv',1,'servav'],['nec',1,'necav'],['vol',1,'volav'],['mov',2,'mov'],['trah',3,'trax'],['pet',3,'petiv'],['quaer',3,'quaesiv'],['occid',3,'occid'],['reg',3,'rex'],['ger',3,'gess'],['iub',2,'iuss'],['constitu',3,'constitu'],['reper',4,'reper'],['inven',4,'inven'],['am',1,'amav'],['habit',1,'habitav'],['salut',1,'salutav'],['ambul',1,'ambulav'],['puls',1,'pulsav'],['pugn',1,'pugnav'],['verber',1,'verberav'],['laud',1,'laudav'],['recit',1,'recitav'],['comput',1,'computav'],['intr',1,'intrav'],['mut',1,'mutav'],['cur',1,'curav'],['vigil',1,'vigilav'],['excit',1,'excitav'],['narr',1,'narrav'],
 ['hab',2,'habu'],['vid',2,'vid'],['doc',2,'docu'],['ten',2,'tenu'],['man',2,'mans'],['iac',2,'iacu'],['cred',3,'credid'],['scrib',3,'scrips'],['leg',3,'leg'],['dic',3,'dix'],['disced',3,'discess'],['relinqu',3,'reliqu'],['mitt',3,'mis'],['rump',3,'rup'],['vinc',3,'vic'],['cad',3,'cecid'],['lud',3,'lus'],['mer',2,'meru'],['respond',2,'respond'],['aud',4,'audiv'],['dorm',4,'dormiv']
 ];
 for(const [stem,conj,perfect] of tenseParadigms){
  present(stem,conj);
  const family=stem+(conj===1?'at':conj===2?'et':'it'),impStem=stem+(conj===1?'aba':conj===4?'ieba':'eba');
  const forms=(root,ends,tense,voice='act')=>ends.forEach((ending,i)=>verbs[root+ending]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'ind',voice,tense});
  forms(impStem,['m','s','t','mus','tis','nt'],'impf');
  forms(impStem,['r','ris','tur','mur','mini','ntur'],'impf','pass');
  if(conj===1||conj===2){const root=stem+(conj===1?'a':'e');forms(root,['bo','bis','bit','bimus','bitis','bunt'],'fut');forms(root,['bor','beris','bitur','bimur','bimini','buntur'],'fut','pass');}
  else{const root=stem+(conj===4?'i':'');forms(root,['am','es','et','emus','etis','ent'],'fut');forms(root,['ar','eris','etur','emur','emini','entur'],'fut','pass');}
  forms(perfect,['i','isti','it','imus','istis','erunt'],'perf');
  forms(perfect,['eram','eras','erat','eramus','eratis','erant'],'plup');
  for(const [ends,tense]of [[['erim','eris','erit','erimus','eritis','erint'],'perf'],[['issem','isses','isset','issemus','issetis','issent'],'plup']])ends.forEach((ending,i)=>verbs[perfect+ending]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'subj',tense});
  verbs[perfect+'isse']={family,num:'any',mode:'inf',voice:'act',tense:'perf'};
 }
 for(const [family,perfect]of [['dat','ded'],['facit','fec'],['fugit','fug'],['capit','cep'],['cupit','cupiv'],['potest','potu']]){
  for(const [ending,i]of ['i','isti','it','imus','istis','erunt'].map((e,i)=>[e,i]))verbs[perfect+ending]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'ind',tense:'perf'};
  verbs[perfect+'isse']={family,num:'any',mode:'inf',tense:'perf'};
 }
 for(const forms of [['volo','vis','vult','volumus','vultis','volunt']])forms.forEach((form,i)=>verbs[form]={family:'vult',num:i<3?'sg':'pl',person:i%3+1,mode:'ind'});
 // Additional finite forms used by the Theseus and Daedalus questions.
 for(const [family,forms,tense] of [
 ['interficit',['interfeci','interfecisti','interfecit','interfecimus','interfecistis','interfecerunt'],'perf'],
 ['conficit',['confeci','confecisti','confecit','confecimus','confecistis','confecerunt'],'perf'],
 ['edit',['edebam','edebas','edebat','edebamus','edebatis','edebant'],'impf'],
 ['reperit',['repperi','repperisti','repperit','repperimus','repperistis','reppererunt'],'perf']
 ])forms.forEach((text,i)=>verbs[text]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'ind',tense});
 for(const [family,sg,pl]of [['interficit','interficit','interficiunt'],['conficit','conficit','conficiunt'],['edit','edit','edunt']]){verbs[sg]={family,num:'sg',mode:'ind'};verbs[pl]={family,num:'pl',mode:'ind'};}
 // Present and imperfect subjunctives introduced in XXVII–XXIX.
 for(const [stem,conj]of [['defend',3],['solv',3],['hab',2],['tac',2],['surg',3],['val',2],['col',3],['labor',1],['quiesc',3],['verber',1],['prehend',3],['ten',2],['vid',2],['includ',3],['scrib',3],['laud',1],['evol',1],['appropinqu',1],['quaer',3],['claud',3],['put',1],['pet',3],['ambul',1],['appell',1],['suscit',1],['redd',3],['reduc',3],['merg',3],['desper',1],['imper',1],['existim',1],['serv',4],['negleg',3],['pasc',3],['inveh',3]]){
  present(stem,conj);
  const family=stem+(conj===1?'at':conj===2?'et':'it');
  for(const [root,tense] of [[stem+(conj===1?'e':conj===2?'ea':conj===4?'ia':'a'),'pres'],[stem+(conj===1?'are':conj===4?'ire':'ere'),'impf']]){
   ['m','s','t','mus','tis','nt'].forEach((ending,i)=>verbs[root+ending]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'subj',tense});
   ['r','ris','tur','mur','mini','ntur'].forEach((ending,i)=>verbs[root+ending]={family,num:i<3?'sg':'pl',person:i%3+1,mode:'subj',tense,voice:'pass'});
  }
 }
 for(const [family,forms,mode,tense]of [
 ['rapit',['rapiam','rapias','rapiat','rapiamus','rapiatis','rapiant'],'subj','pres'],
 ['rapit',['raperem','raperes','raperet','raperemus','raperetis','raperent'],'subj','impf'],
 ['rapit',['rapio','rapis','rapit','rapimus','rapitis','rapiunt'],'ind','pres'],
 ['servit',['serviebam','serviebas','serviebat','serviebamus','serviebatis','serviebant'],'ind','impf'],
 ['existimat',['existimabam','existimabas','existimabat','existimabamus','existimabatis','existimabant'],'ind','impf'],
 ['vehit',['vexi','vexisti','vexit','veximus','vexistis','vexerunt'],'ind','perf'],
 ['emit',['emi','emisti','emit','emimus','emistis','emerunt'],'ind','perf']
 ])forms.forEach((text,i)=>verbs[text]={family,num:i<3?'sg':'pl',person:i%3+1,mode,tense});
 for(const [stem,conj]of [['lav',1],['cen',1],['coqu',3],['fund',3],['misc',2],['plac',2],['bib',3],['pot',1],['sol',2]])present(stem,conj);
 for(const [family,sg,pl]of [['novit','novit','noverunt'],['aufert','abstulit','abstulerunt']]){verbs[sg]={family,num:'sg',mode:'ind',tense:'perf'};verbs[pl]={family,num:'pl',mode:'ind',tense:'perf'};}
 for(const [voice,forms]of [['act',['capiam','capias','capiat','capiamus','capiatis','capiant']],['pass',['capiar','capiaris','capiatur','capiamur','capiamini','capiantur']]])forms.forEach((text,i)=>verbs[text]={family:'capit',num:i<3?'sg':'pl',person:i%3+1,voice,mode:'subj'});
 for(const [text,c]of [['casus','nom/gen'],['casum','acc'],['casui','dat'],['casu','abl']])morphology[text]={family:'casus',case:c,num:'sg',gen:'m'};
 const adverbs={};for(const forms of [['recte','rectius','rectissime'],['pulchre','pulchrius','pulcherrime'],['clare','clarius','clarissime'],['fortiter','fortius','fortissime'],['leviter','levius','levissime'],['breviter','brevius','brevissime'],['prave'],['severe']])forms.forEach((text,i)=>adverbs[text]={family:forms[0],degree:i});
 const copula={sum:['pres','ind','sg'],es:['pres','ind','sg'],est:['pres','ind','sg'],sumus:['pres','ind','pl'],estis:['pres','ind','pl'],sunt:['pres','ind','pl'],eram:['impf','ind','sg'],eras:['impf','ind','sg'],erat:['impf','ind','sg'],erant:['impf','ind','pl'],eramus:['impf','ind','pl'],eratis:['impf','ind','pl'],ero:['fut','ind','sg'],eris:['fut','ind','sg'],erimus:['fut','ind','pl'],eritis:['fut','ind','pl'],fui:['perf','ind','sg'],fuisti:['perf','ind','sg'],fuimus:['perf','ind','pl'],fuistis:['perf','ind','pl'],fuit:['perf','ind','sg'],fuerunt:['perf','ind','pl'],erit:['fut','ind','sg'],erunt:['fut','ind','pl'],sim:['pres','subj','sg'],sis:['pres','subj','sg'],simus:['pres','subj','pl'],sitis:['pres','subj','pl'],sit:['pres','subj','sg'],sint:['pres','subj','pl'],essem:['impf','subj','sg'],esses:['impf','subj','sg'],essemus:['impf','subj','pl'],essetis:['impf','subj','pl'],esset:['impf','subj','sg'],essent:['impf','subj','pl']};
 function substitution(a,e){if(adverbs[a.key]&&adverbs[e.key]&&adverbs[a.key].family===adverbs[e.key].family)return 'F';const x=morphology[a.key],y=subjectAlternatives.has(e.key)?{...morphology[e.key],case:'nom',num:'pl'}:morphology[e.key],av=verbs[a.key],ev=verbs[e.key];if(av&&ev&&av.family===ev.family)return (av.voice||'act')!==(ev.voice||'act')?'GV':av.mode!==ev.mode?'Mod':(av.tense||'pres')!==(ev.tense||'pres')?'Temp':av.num!==ev.num?'Num':'F';if(copula[a.key]&&copula[e.key]){const aa=copula[a.key],ee=copula[e.key];return aa[1]!==ee[1]?'Mod':aa[0]!==ee[0]?'Temp':aa[2]!==ee[2]?'Num':'F';}
  if(x&&y&&x.family===y.family)return x.num!==y.num?'Num':x.gen!==y.gen&&x.gen!=='any'&&y.gen!=='any'?(x.adjective?'Kong':'Gen'):x.case!==y.case?'C':'F';
  if(rowDistance([...a.key],[...e.key])<=1&&Math.max(a.key.length,e.key.length)>=4)return 'Orth';return ['et','sed','in','non'].includes(a.key)||['et','sed','in','non'].includes(e.key)?'Syn':'V';
 }
 // Coordinated noun alternatives may exchange places without changing the answer.
 let reorderedAlternatives=false;
 for(let k=0;k<expected.length-2;k++)if(expected[k+1].key==='aut'){
  const left=morphology[expected[k].key],right=morphology[expected[k+2].key];if(!left||!right||left.adjective||right.adjective)continue;
  for(let n=0;n<actual.length-2;n++)if(actual[n+1].key==='aut'&&morphology[actual[n].key]?.family===right.family&&morphology[actual[n+2].key]?.family===left.family){[expected[k],expected[k+2]]=[expected[k+2],expected[k]];reorderedAlternatives=true;break;}
 }
 // An -ī noun paired with a plural subject and sunt is nominative plural,
 // although the isolated form can also be genitive singular.
 const subjectAlternatives=new Set();
 if(expected.some(w=>w.key==='sunt'))for(let k=0;k<expected.length;k++){const w=expected[k],m=morphology[w.key];if(m?.case!=='gen'||m.num!=='sg'||!w.key.endsWith('i'))continue;const other=expected[k+1]?.key==='aut'?expected[k+2]:expected[k-1]?.key==='aut'?expected[k-2]:null,om=morphology[other?.key];if(om?.num==='pl'&&om.case.includes('nom'))subjectAlternatives.add(w.key);}
 if(reorderedAlternatives&&actual.length===expected.length&&actual.every((w,k)=>w.key===expected[k].key)){for(let k=0;k<actual.length;k++)if(written(actual[k].text)!==written(expected[k].text))add('Orth',actual[k],'Prüfe die Makronzeichen.',{expected:expected[k].text});addCapital();return{verdict:issues.length?'warning':'correct',reference,issues};}
 const bag=a=>a.map(w=>w.key).sort().join('|');
 if(bag(actual)===bag(expected)){
  const queues=new Map();expected.forEach((w,i)=>{if(!queues.has(w.key))queues.set(w.key,[]);queues.get(w.key).push(i);});const mapped=actual.map(w=>({...w,target:queues.get(w.key).shift()}));
  const grouped=[];for(let i=0;i<mapped.length;i++){const w=mapped[i],next=mapped[i+1];let end=i;if(next&&next.target===w.target+1&&(w.key==='in'||morphology[w.key]&&!morphology[w.key].adjective&&morphology[next.key]?.adjective))end=i+1;if(mapped[i+1]?.key==='et'&&mapped[i+2]?.target===w.target+2&&mapped[i+1].target===w.target+1)end=i+2;grouped.push({start:w.start,end:mapped[end].end,target:w.target});i=end;}
  const sorted=[...grouped].sort((a,b)=>a.target-b.target);const order=grouped.map(p=>({start:p.start,end:p.end,number:sorted.indexOf(p)+1}));add('St',{start:0,end:String(value).length},'Orientiere dich in dieser Übung an der hinterlegten Stellung der Wortgruppen.',{weight:.25,order,ranges:order.map(({start,end})=>({start,end}))});addCapital();return{verdict:'warning',reference,issues};
 }
 // Sequence alignment marks substitutions separately from genuinely extra words.
 const dp=Array.from({length:actual.length+1},()=>Array(expected.length+1).fill(0));for(let i=0;i<=actual.length;i++)dp[i][0]=i;for(let j=0;j<=expected.length;j++)dp[0][j]=j;
 for(let i=1;i<=actual.length;i++)for(let j=1;j<=expected.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(actual[i-1].key===expected[j-1].key?0:1));
 let i=actual.length,j=expected.length;const operations=[];while(i||j){if(i&&j&&dp[i][j]===dp[i-1][j-1]+(actual[i-1].key===expected[j-1].key?0:1)){operations.push({a:actual[--i],e:expected[--j]});}else if(i&&dp[i][j]===dp[i-1][j]+1)operations.push({a:actual[--i]});else operations.push({e:expected[--j],at:i<actual.length?actual[i].start:String(value).length});}
 for(const op of operations.reverse()){if(op.a&&op.e){if(op.a.key!==op.e.key)add(substitution(op.a,op.e),op.a,'Vergleiche Form und Verwendung dieses Wortes.',{expected:op.e.text});else if(op.a.text.toLowerCase().normalize('NFC')!==op.e.text.toLowerCase().normalize('NFC'))add('Orth',op.a,'Prüfe die Makronzeichen.',{expected:op.e.text});}else if(op.a)add('St',op.a,'Zusätzliches Wort gegenüber der passenden Musterformulierung.',{strike:true,weight:.25});else add(op.e.key==='non'?'S':'L',{start:op.at,end:op.at},op.e.key==='non'?'Die fehlende Verneinung verändert den Sinn.':'In dieser Antwort fehlt ein Wort.',{expected:op.e.text,weight:1});}
 addCapital();return{verdict:issues.every(i=>['Orth','St','A'].includes(i.code))?'warning':'incorrect',reference,issues,note:shortNote};
}
