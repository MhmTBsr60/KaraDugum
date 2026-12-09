/* UI-only text additions; the 25 installed locales remain unchanged. */
(()=>{'use strict';
const keys=['OYUNDAN ÇIK','REKLAMLA EK ÇEVİRME'];
const translations={
 en:['EXIT GAME','EXTRA SPIN WITH ADS'],zh:['退出游戏','看广告额外转动'],hi:['खेल से बाहर निकलें','विज्ञापन से अतिरिक्त चक्र'],es:['SALIR DEL JUEGO','GIRO EXTRA CON ANUNCIOS'],ar:['الخروج من اللعبة','دورة إضافية بالإعلانات'],fr:['QUITTER LE JEU','TOUR BONUS AVEC PUB'],bn:['গেম থেকে বের হন','বিজ্ঞাপনে অতিরিক্ত ঘূর্ণন'],pt:['SAIR DO JOGO','GIRO EXTRA COM ANÚNCIOS'],ru:['ВЫЙТИ ИЗ ИГРЫ','ВРАЩЕНИЕ ЗА РЕКЛАМУ'],ur:['کھیل سے نکلیں','اشتہار سے اضافی چکر'],id:['KELUAR DARI GAME','PUTAR EKSTRA DENGAN IKLAN'],de:['SPIEL VERLASSEN','EXTRADREHUNG MIT WERBUNG'],ja:['ゲームを終了','広告で追加スピン'],mr:['खेळातून बाहेर पडा','जाहिरातीने अतिरिक्त फेरी'],vi:['THOÁT TRÒ CHƠI','LƯỢT QUAY THÊM QUA QUẢNG CÁO'],te:['ఆట నుండి నిష్క్రమించు','ప్రకటనతో అదనపు స్పిన్'],ha:['FITA DAGA WASA','ƘARIN JUYAWA DA TALLA'],ta:['விளையாட்டிலிருந்து வெளியேறு','விளம்பரத்தில் கூடுதல் சுழற்சி'],pa:['ਖੇਡ ਤੋਂ ਬਾਹਰ ਜਾਓ','ਇਸ਼ਤਿਹਾਰ ਨਾਲ ਵਾਧੂ ਚੱਕਰ'],sw:['TOKA KWENYE MCHEZO','MZUNGUKO WA ZIADA KWA TANGAZO'],tl:['LUMABAS SA LARO','DAGDAG NA IKOT SA ANUNSIYO'],fa:['خروج از بازی','چرخش اضافه با تبلیغ'],ko:['게임 종료','광고로 추가 회전'],jv:['METU SAKA DOLANAN','PUTERAN TAMBAHAN KARO IKLAN']
};
for(const [code,values] of Object.entries(translations))for(let i=0;i<keys.length;i++)window.kdLocaleData.dict[code][keys[i]]=values[i];
})();
