OPPO STOCK MANAGER — সেটআপ নির্দেশিকা

ফোল্ডারের ফাইল:
- index.html : অ্যাপের UI
- app.js : IndexedDB, IMEI validation, Stock In/Out, Firebase sync
- manifest.json + icon.svg : PWA পরিচিতি
- sw.js : offline cache

১) PWA চালু:
PWA install করতে HTTPS hosting প্রয়োজন। GitHub Pages / Netlify / Firebase Hosting-এ এই ফাইলগুলো আপলোড করুন। শুধু file:// দিয়ে খুললে Service Worker ও install কাজ করবে না।
Android Chrome-এ হোস্ট করা URL খুলুন → মেনু → Install app / Add to Home screen।

২) লোকাল ডাটা:
ডাটা IndexedDB-তে থাকে এবং অফলাইনে কাজ করে। নিয়মিত Backup JSON ডাউনলোড করুন। ব্রাউজারের ডাটা ক্লিয়ার বা ফোন নষ্ট হলে লোকাল ডাটা হারাতে পারে।

৩) Firebase Cloud Sync:
ক্লাউড সিঙ্ক ঐচ্ছিক; আপনার Firebase project লাগবে।
- Firebase Console-এ project তৈরি করুন।
- Authentication → Email/Password enable করুন এবং ব্যবহারকারী তৈরি করুন।
- Firestore Database তৈরি করুন।
- Web app config JSON কপি করে অ্যাপের Firebase Config ঘরে দিন।
- Firestore rules-এ শুধু লগইন করা ব্যবহারকারীকে নির্দিষ্ট দোকানের ডাটা পড়া/লেখার অনুমতি দিন। উদাহরণ (নিজের নিরাপত্তা নীতি যাচাই করে ব্যবহার করুন):

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /stores/{storeId}/inventory/{docId} {
      allow read, write: if request.auth != null;
    }
  }
}

উপরের সহজ rules-এ যেকোনো authenticated user stores path-এর ডাটা অ্যাক্সেস করতে পারে। একাধিক দোকান/ব্যবহারকারী থাকলে অবশ্যই storeId-ভিত্তিক membership যাচাই যুক্ত করুন। প্রোডাকশনে এই rules অপরিবর্তিতভাবে ব্যবহার করবেন না।
- একই দোকানের সব ডিভাইসে একই Sync ID দিন।
- অ্যাপের ক্লাউড সেটিংসে config, Sync ID, ইমেইল, পাসওয়ার্ড দিয়ে সাইন ইন করুন।
- প্রথমবার Sync করলে লোকাল ডাটা আপলোড হবে; পরেরবার merge হবে।

গুরুত্বপূর্ণ সীমাবদ্ধতা:
- এটি একটি কার্যকর starter PWA, কিন্তু বাস্তব দোকানে ব্যবহারের আগে কয়েকটি আলাদা ডিভাইসে পরীক্ষা করুন।
- Firebase sync এখন ম্যানুয়াল; স্বয়ংক্রিয় real-time sync নয়। একই সময়ে বহু ডিভাইসে এডিট করলে conflict হতে পারে।
- IMEI 1-কে মূল unique key করা হয়েছে; IMEI 1/2 cross-check করা হয়।
- IMEI নম্বর সংবেদনশীল ব্যবসায়িক তথ্য। ফোনে screen lock রাখুন, Firebase rules শক্ত করুন, পাসওয়ার্ড কাউকে দেবেন না।
- কোনো অ্যাপকে পরীক্ষা ছাড়া ১০০% নির্ভুল বা নিরাপদ বলা যায় না।
