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

   cat: breaking | local | pakistan (general) | kpk | districts | politics |
        sindh | punjab | balochistan | weather | education | sports | opinion
   img: khali chhor dein, ya "./assets/news/photo.jpg"
   hero: true = sab se bari khabar
   districts ke liye ye line bhi daalein:  district: "Tank",
*/
(function () {
  const MERI_KHABRAIN = [

  ];

  const items = MERI_KHABRAIN.map(function (n) {
    let h = 0;
    for (const c of n.title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Object.assign({ cat: "local", sum: "", img: "", author: "Frontier Today Desk", time: "" }, n, {
      id: "m" + h,
      body: String(n.body || n.sum || "").replace(/\n+/g, "|")
    });
  });
  window.NEWS = items.concat(window.NEWS || []);
})();
