/* ===== APNI KHABRAIN YAHAN LIKHEIN =====
   Bot is file ko kabhi nahi chherta.

   Nayi khabar: neeche wala namoona copy karein, "const MERI_KHABRAIN = [" ke
   foran baad paste karein (comment ke bahar), aur text badal dein.
   Sab se upar wali khabar sab se pehle nazar aati hai.

   NAMOONA:
   {
     cat: "local",
     title: "Khabar ki surkhi",
     sum: "Ek do line ka khulasa",
     body: `Pehla paragraph.
Doosra paragraph.`,
     img: "",
     author: "Frontier Today Desk",
     time: "25 دسمبر 2026",
     hero: false
   },

   cat (site ke tabs wale hi): breaking | pakistan | world | sports |
        entertainment | business | health | crime | scitech | amazing |
        factcheck | blog
   Purane naam (local/kpk/districts/politics/sindh/punjab/balochistan/
   weather/education) khud pakistan mein, opinion blog mein chala jata hai.
   Asaan tareeqa: site ke #admin panel se publish karein (48 ghante top).
   img: khali chhor dein, ya "./assets/news/photo.jpg"
   hero: true = sab se bari khabar
   districts ke liye ye line bhi daalein:  district: "Tank",
*/
(function () {
  const MERI_KHABRAIN = [

  ];

  const CATMAP = { local: "pakistan", kpk: "pakistan", districts: "pakistan",
    politics: "pakistan", sindh: "pakistan", punjab: "pakistan",
    balochistan: "pakistan", weather: "pakistan", education: "pakistan",
    opinion: "blog" };
  const items = MERI_KHABRAIN.map(function (n) {
    let h = 0;
    for (const c of n.title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Object.assign({ cat: "pakistan", sum: "", img: "", author: "Frontier Today Desk", time: "" }, n, {
      id: "m" + h,
      cat: CATMAP[n.cat] || n.cat || "pakistan",
      sourceName: "Frontier Today",
      body: String(n.body || n.sum || "").replace(/\n+/g, "|")
    });
  });
  window.NEWS = items.concat(window.NEWS || []);
})();
