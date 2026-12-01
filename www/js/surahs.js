// Surah metadata. ayahs = standard count (without Bismillah).
// The Jamaat counts Bismillah as verse 1 for every surah except At-Tawbah (9);
// Al-Fatihah already counts it in the standard count. See jamaatAyahCount().
export const SURAHS = [
  ["الفاتحة","Al-Fatihah",7,"M"],["البقرة","Al-Baqarah",286,"D"],["آل عمران","Al-Imran",200,"D"],["النساء","An-Nisa",176,"D"],
  ["المائدة","Al-Ma'idah",120,"D"],["الأنعام","Al-An'am",165,"M"],["الأعراف","Al-A'raf",206,"M"],["الأنفال","Al-Anfal",75,"D"],
  ["التوبة","At-Tawbah",129,"D"],["يونس","Yunus",109,"M"],["هود","Hud",123,"M"],["يوسف","Yusuf",111,"M"],
  ["الرعد","Ar-Ra'd",43,"D"],["إبراهيم","Ibrahim",52,"M"],["الحجر","Al-Hijr",99,"M"],["النحل","An-Nahl",128,"M"],
  ["الإسراء","Bani Isra'il",111,"M"],["الكهف","Al-Kahf",110,"M"],["مريم","Maryam",98,"M"],["طه","Ta Ha",135,"M"],
  ["الأنبياء","Al-Anbiya",112,"M"],["الحج","Al-Hajj",78,"D"],["المؤمنون","Al-Mu'minun",118,"M"],["النور","An-Nur",64,"D"],
  ["الفرقان","Al-Furqan",77,"M"],["الشعراء","Ash-Shu'ara",227,"M"],["النمل","An-Naml",93,"M"],["القصص","Al-Qasas",88,"M"],
  ["العنكبوت","Al-'Ankabut",69,"M"],["الروم","Ar-Rum",60,"M"],["لقمان","Luqman",34,"M"],["السجدة","As-Sajdah",30,"M"],
  ["الأحزاب","Al-Ahzab",73,"D"],["سبإ","Saba",54,"M"],["فاطر","Fatir",45,"M"],["يس","Ya Sin",83,"M"],
  ["الصافات","As-Saffat",182,"M"],["ص","Sad",88,"M"],["الزمر","Az-Zumar",75,"M"],["غافر","Al-Mu'min",85,"M"],
  ["فصلت","Ha Mim As-Sajdah",54,"M"],["الشورى","Ash-Shura",53,"M"],["الزخرف","Az-Zukhruf",89,"M"],["الدخان","Ad-Dukhan",59,"M"],
  ["الجاثية","Al-Jathiyah",37,"M"],["الأحقاف","Al-Ahqaf",35,"M"],["محمد","Muhammad",38,"D"],["الفتح","Al-Fath",29,"D"],
  ["الحجرات","Al-Hujurat",18,"D"],["ق","Qaf",45,"M"],["الذاريات","Adh-Dhariyat",60,"M"],["الطور","At-Tur",49,"M"],
  ["النجم","An-Najm",62,"M"],["القمر","Al-Qamar",55,"M"],["الرحمن","Ar-Rahman",78,"M"],["الواقعة","Al-Waqi'ah",96,"M"],
  ["الحديد","Al-Hadid",29,"D"],["المجادلة","Al-Mujadilah",22,"D"],["الحشر","Al-Hashr",24,"D"],["الممتحنة","Al-Mumtahanah",13,"D"],
  ["الصف","As-Saff",14,"D"],["الجمعة","Al-Jumu'ah",11,"D"],["المنافقون","Al-Munafiqun",11,"D"],["التغابن","At-Taghabun",18,"D"],
  ["الطلاق","At-Talaq",12,"D"],["التحريم","At-Tahrim",12,"D"],["الملك","Al-Mulk",30,"M"],["القلم","Al-Qalam",52,"M"],
  ["الحاقة","Al-Haqqah",52,"M"],["المعارج","Al-Ma'arij",44,"M"],["نوح","Nuh",28,"M"],["الجن","Al-Jinn",28,"M"],
  ["المزمل","Al-Muzzammil",20,"M"],["المدثر","Al-Muddaththir",56,"M"],["القيامة","Al-Qiyamah",40,"M"],["الإنسان","Ad-Dahr",31,"D"],
  ["المرسلات","Al-Mursalat",50,"M"],["النبإ","An-Naba",40,"M"],["النازعات","An-Nazi'at",46,"M"],["عبس","'Abasa",42,"M"],
  ["التكوير","At-Takwir",29,"M"],["الإنفطار","Al-Infitar",19,"M"],["المطففين","At-Tatfif",36,"M"],["الإنشقاق","Al-Inshiqaq",25,"M"],
  ["البروج","Al-Buruj",22,"M"],["الطارق","At-Tariq",17,"M"],["الأعلى","Al-A'la",19,"M"],["الغاشية","Al-Ghashiyah",26,"M"],
  ["الفجر","Al-Fajr",30,"M"],["البلد","Al-Balad",20,"M"],["الشمس","Ash-Shams",15,"M"],["الليل","Al-Lail",21,"M"],
  ["الضحى","Ad-Duha",11,"M"],["الشرح","Alam Nashrah",8,"M"],["التين","At-Tin",8,"M"],["العلق","Al-'Alaq",19,"M"],
  ["القدر","Al-Qadr",5,"M"],["البينة","Al-Bayyinah",8,"D"],["الزلزلة","Al-Zilzal",8,"D"],["العاديات","Al-'Adiyat",11,"M"],
  ["القارعة","Al-Qari'ah",11,"M"],["التكاثر","At-Takathur",8,"M"],["العصر","Al-'Asr",3,"M"],["الهمزة","Al-Humazah",9,"M"],
  ["الفيل","Al-Fil",5,"M"],["قريش","Quraish",4,"M"],["الماعون","Al-Ma'un",7,"M"],["الكوثر","Al-Kauthar",3,"M"],
  ["الكافرون","Al-Kafirun",6,"M"],["النصر","An-Nasr",3,"D"],["المسد","Al-Lahab",5,"M"],["الإخلاص","Al-Ikhlas",4,"M"],
  ["الفلق","Al-Falaq",5,"M"],["الناس","An-Nas",6,"M"]
];

export const hasSeparateBismillah = (n) => n !== 1 && n !== 9;
export const jamaatAyahCount = (n) => SURAHS[n - 1][2] + (hasSeparateBismillah(n) ? 1 : 0);
// Convert Jamaat verse number -> standard (Tanzil) verse number. Returns 0 for the Bismillah verse.
export const toStandardAyah = (s, v) => hasSeparateBismillah(s) ? v - 1 : v;

// Start of each Juz (Para), in standard numbering [surah, ayah], with its Urdu name.
export const JUZ = [
  [1,1,"الٓمّٓ"],[2,142,"سَیَقُوْلُ"],[2,253,"تِلْکَ الرُّسُلُ"],[3,93,"لَنْ تَنَالُوْا"],[4,24,"وَالْمُحْصَنٰتُ"],[4,148,"لَا یُحِبُّ اللّٰہُ"],
  [5,83,"وَاِذَا سَمِعُوْا"],[6,111,"وَلَوْ اَنَّنَا"],[7,88,"قَالَ الْمَلَاُ"],[8,41,"وَاعْلَمُوْا"],[9,93,"یَعْتَذِرُوْنَ"],[11,6,"وَمَا مِنْ دَآبَّۃٍ"],
  [12,53,"وَمَاۤ اُبَرِّئُ"],[15,1,"رُبَمَا"],[17,1,"سُبْحٰنَ الَّذِیْۤ"],[18,75,"قَالَ اَلَمْ"],[21,1,"اِقْتَرَبَ لِلنَّاسِ"],[23,1,"قَدْ اَفْلَحَ"],
  [25,21,"وَقَالَ الَّذِیْنَ"],[27,56,"اَمَّنْ خَلَقَ"],[29,46,"اُتْلُ مَاۤ اُوْحِیَ"],[33,31,"وَمَنْ یَّقْنُتْ"],[36,28,"وَمَا لِیَ"],[39,32,"فَمَنْ اَظْلَمُ"],
  [41,47,"اِلَیْہِ یُرَدُّ"],[46,1,"حٰمٓ"],[51,31,"قَالَ فَمَا خَطْبُکُمْ"],[58,1,"قَدْ سَمِعَ اللّٰہُ"],[67,1,"تَبٰرَکَ الَّذِیْ"],[78,1,"عَمَّ یَتَسَآءَلُوْنَ"]
];
// Standard -> Jamaat verse number (Bismillah counted as verse 1, except in surahs 1 and 9)
export const toJamaatAyah = (s, v) => hasSeparateBismillah(s) ? v + 1 : v;
