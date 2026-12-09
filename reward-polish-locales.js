(()=>{'use strict';const labels={en:'ADS REMAINING',zh:'剩余广告',hi:'विज्ञापन शेष',es:'ANUNCIOS RESTANTES',ar:'إعلانات متبقية',fr:'PUBS RESTANTES',bn:'বিজ্ঞাপন বাকি',pt:'ANÚNCIOS RESTANTES',ru:'ОСТАЛОСЬ РЕКЛАМ',ur:'اشتہار باقی',id:'IKLAN TERSISA',de:'WERBUNGEN ÜBRIG',ja:'残り広告',mr:'जाहिराती बाकी',vi:'QUẢNG CÁO CÒN LẠI',te:'మిగిలిన ప్రకటనలు',ha:'TALLACE DA SUKA RAGE',ta:'மீதமுள்ள விளம்பரங்கள்',pa:'ਬਾਕੀ ਇਸ਼ਤਿਹਾਰ',sw:'MATANGAZO YALIYOSALIA',tl:'NATITIRANG ANUNSIYO',fa:'تبلیغ باقی‌مانده',ko:'남은 광고',jv:'IKLAN ISIH ANA'};const chest={
en:['New chest tomorrow.','+20 crystals earned!','+20 crystals · +1 hint'],
zh:['明天开启新宝箱。','获得20水晶！','+20水晶 · +1提示'],
hi:['कल नया संदूक खुलेगा।','+20 क्रिस्टल मिले!','+20 क्रिस्टल · +1 संकेत'],
es:['Mañana habrá otro cofre.','¡+20 cristales!','+20 cristales · +1 pista'],
ar:['يفتح صندوق جديد غدًا.','ربحت 20 بلورة!','20 بلورة · تلميح واحد'],
fr:['Nouveau coffre demain.','+20 cristaux gagnés !','+20 cristaux · +1 indice'],
bn:['আগামীকাল নতুন সিন্দুক খুলবে।','+২০ ক্রিস্টাল পেলেন!','+২০ ক্রিস্টাল · +১ ইঙ্গিত'],
pt:['Novo baú amanhã.','+20 cristais ganhos!','+20 cristais · +1 dica'],
ru:['Новый сундук завтра.','Получено +20 кристаллов!','+20 кристаллов · +1 подсказка'],
ur:['کل نیا صندوق کھلے گا۔','+20 کرسٹل ملے!','+20 کرسٹل · +1 اشارہ'],
id:['Peti baru besok.','+20 kristal didapat!','+20 kristal · +1 petunjuk'],
de:['Morgen neue Truhe.','+20 Kristalle erhalten!','+20 Kristalle · +1 Hinweis'],
ja:['明日、新しい宝箱が開きます。','水晶20個獲得！','水晶20個 · ヒント1個'],
mr:['उद्या नवीन पेटी उघडेल.','+20 स्फटिक मिळाले!','+20 स्फटिक · +1 संकेत'],
vi:['Mai có rương mới.','Nhận +20 pha lê!','+20 pha lê · +1 gợi ý'],
te:['రేపు కొత్త పెట్టె తెరుచుకుంటుంది.','+20 స్ఫటికాలు లభించాయి!','+20 స్ఫటికాలు · +1 సూచన'],
ha:['Sabon akwati gobe.','An sami +20 lu’ulu’u!','+20 lu’ulu’u · +1 alama'],
ta:['நாளை புதிய பெட்டி திறக்கும்.','+20 படிகங்கள் கிடைத்தன!','+20 படிகங்கள் · +1 குறிப்பு'],
pa:['ਕੱਲ੍ਹ ਨਵਾਂ ਸੰਦੂਕ ਖੁੱਲ੍ਹੇਗਾ।','+20 ਕ੍ਰਿਸਟਲ ਮਿਲੇ!','+20 ਕ੍ਰਿਸਟਲ · +1 ਸੰਕੇਤ'],
sw:['Sanduku jipya kesho.','Umepata fuwele 20!','+20 fuwele · +1 kidokezo'],
tl:['Bagong baul bukas.','+20 kristal ang nakuha!','+20 kristal · +1 pahiwatig'],
fa:['فردا صندوق جدید باز می‌شود.','۲۰ کریستال گرفتی!','۲۰ کریستال · ۱ راهنما'],
ko:['내일 새 상자가 열립니다.','크리스탈 20개 획득!','크리스탈 20개 · 힌트 1개'],
jv:['Peti anyar sesuk.','Entuk +20 kristal!','+20 kristal · +1 pitunjuk']
};
for(const [code,label]of Object.entries(labels)){const d=window.kdLocaleData.dict[code];d['KALAN REKLAM']=label;const [tomorrow,earned,bonus]=chest[code];d['Yarın yeni sandık açılır.']=tomorrow;d['+20 kristal kazandın!']=earned;d['+20 kristal ve +1 ipucu kazandın!']=bonus;}
})();
