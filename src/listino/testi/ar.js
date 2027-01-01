// العربية: modern standard Arabic for developers and brokers in the Gulf, short and warm, one person spoken to, Western digits.
// {e} is an amount, {n} a number. Where the noun changes with the number (2, 3 to 10, 11 and more) the exact number wins over {n}.
const uguali = Object.fromEntries(['WhatsApp', 'omnya', 'lab', 'Essential', 'Signature', 'Flagship'].map((x) => [x, x]));
const conta = {};
for (let i = 2; i <= 20; i++) {
  const sh = i === 2 ? 'شقتان مفروشتان' : i < 11 ? `${i} شقق مفروشة` : `${i} شقة مفروشة`, gh = i === 2 ? 'غرفتان مفروشتان' : i < 11 ? `${i} غرف مفروشة` : `${i} غرفة مفروشة`;
  conta[`${i} furnished apartments to walk through`] = `${sh} للتجوّل داخلها`; conta[`${i} furnished rooms to walk through`] = `${gh} للتجوّل داخلها`;
  conta[`${i} more apartments`] = i === 2 ? 'شقتان إضافيتان' : i < 11 ? `${i} شقق إضافية` : `${i} شقة إضافية`; conta[`${i} more rooms`] = i === 2 ? 'غرفتان إضافيتان' : i < 11 ? `${i} غرف إضافية` : `${i} غرفة إضافية`;
  conta[`${i} images`] = i < 11 ? `${i} صور` : `${i} صورة`;
}
export default {
  ...uguali, ...conta,
  'Kilvan': 'Kilvan', 'The Townhall': 'The Townhall', 'Burj Al Waha': 'برج الواحة', 'Email': 'البريد الإلكتروني', 'Hosting': 'الاستضافة', 'No': 'لا', 'Yes': 'نعم',
  // الصفحة الأولى
  'Our': 'قائمة', 'prices': 'أسعارنا',
  'Choose what you need and see the price straight away, the more you commission the less you pay': 'اختر ما تحتاجه وشاهد السعر فورًا، وكلما طلبت أكثر دفعت أقل',
  '{n} launch': 'عرض انطلاقة {n}', 'off everything for the new year': 'خصم على كل شيء مع بداية العام',
  'Interactive 3D': '3D تفاعلي', 'Buyers pick their floor and walk inside': 'يختار المشتري طابقه ويتجوّل في الداخل',
  'Images and film': 'صور وفيلم', 'Renders, videos and reels for your launch': 'صور واقعية وفيديو وريلز لإطلاق مشروعك',
  'Website': 'موقع إلكتروني', 'A site for your project that opens in 3D': 'موقع لمشروعك يبدأ بمشهد 3D',
  'Complete 3D pack': 'باقة 3D الكاملة', 'Interactive 3D, renders and films in a single pack': '3D تفاعلي وصور وأفلام في باقة واحدة',
  'All in one': 'الكل في باقة', 'from': 'من',
  'Our projects': 'مشاريعنا', 'see them now': 'شاهدها الآن', 'Renders and film': 'صور وفيلم', 'Dubai Penthouse': 'بنتهاوس دبي',
  'More than': 'أكثر من', 'customers': 'عميل', 'in over {n} countries': 'في أكثر من {n} دولة', 'Between projects, lessons, playbooks and our 3D club': 'بين مشاريع ودروس وأدلة عمل ونادينا لعشّاق الـ 3D',
  'Our prices': 'أسعارنا',
  'Clear prices for interactive 3D, photorealistic renderings, films and launch packages, and a {e} demo to start: your building with one floor to click, in as little as {n} days.': 'أسعار واضحة للـ 3D التفاعلي والصور الواقعية والأفلام وباقات الإطلاق، وتجربة بـ {e} للبداية: مبناك بطابق تفاعلي واحد، وقد يكون جاهزًا خلال يومين فقط.',
  // العملة
  'Prices in {cur} at today’s rate, you pay in euro': 'الأسعار بعملة {cur} حسب سعر الصرف اليوم، والدفع باليورو', 'Show in euro': 'اعرضها باليورو', 'Prices in euro': 'الأسعار باليورو', 'Show in {cur}': 'اعرضها بعملة {cur}',
  'You pay in euro, here the prices are at today’s exchange rate': 'الدفع باليورو، والأسعار هنا حسب سعر الصرف اليوم',
  // العناوين
  'Prices': 'الأسعار', 'What’s included': 'ماذا يشمل السعر',
  'What do you': 'ماذا لديك', 'already have?': 'حاليًا؟', 'What are you': 'ماذا', 'building?': 'تبني؟', 'Which': 'أي', 'website?': 'موقع تريد؟', 'pack?': 'باقة تريد؟', 'How many': 'كم', 'images?': 'صورة تحتاج؟', 'How long': 'ما مدة', 'is the film?': 'الفيلم؟',
  'The more you have, the less you pay': 'كلما كان لديك أكثر، دفعت أقل',
  'Interactive 3D, a film, {n} images and {n} reels, all together': '3D تفاعلي وفيلم و{n} صورة و{n} ريلز، كلها معًا',
  'Your texts and photos, our design, ready within a week': 'نصوصك وصورك وتصميمنا، جاهز خلال أسبوع',
  'The more you take, the less each one costs': 'كلما زاد العدد، قلّ سعر الصورة',
  'Music, editing and colour are always in the price': 'الموسيقى والمونتاج والألوان ضمن السعر دائمًا',
  'Images, a film and vertical reels for one launch': 'صور وفيلم وريلز عمودية لإطلاق مشروعك',
  'Every project is different, we price it on your plans': 'كل مشروع مختلف، لذلك نسعّره بناءً على مخططاتك',
  // البطاقات
  'A tower': 'برج', 'A house': 'منزل', 'Other': 'غير ذلك',
  'Floor plans only': 'المخططات فقط', 'PDF or DWG files': 'ملفات PDF أو DWG', 'Plans and photos': 'مخططات وصور', 'Photos of your style': 'صور للأسلوب الذي تحبه', 'A 3D model': 'نموذج 3D', 'Revit, IFC, FBX or GLB': 'Revit أو IFC أو FBX أو GLB', '3D and renders': 'نموذج 3D وصور', 'The 3D file and images': 'ملف الـ 3D مع الصور النهائية',
  'Hotel or resort': 'فندق أو منتجع', 'Guests choose their room or villa': 'يختار الضيف غرفته أو فيلته', 'Villas and masterplan': 'فلل ومخطط رئيسي', 'Buyers choose street and home': 'يختار المشتري الشارع والمنزل', 'Stadium or arena': 'ملعب أو صالة', 'Fans choose their seat': 'يختار المشجّع مقعده', 'Something else': 'شيء آخر', 'A yacht, a jet, a train, tell us': 'يخت أو طائرة أو قطار، أخبرنا',
  'your-project.com': 'your-project.com',
  'Around our interactive 3D': 'حول الـ 3D التفاعلي', 'First the interactive 3D, then the whole site around it': 'نبدأ بالـ 3D التفاعلي ثم نبني الموقع حوله', 'A site that starts in 3D': 'موقع يبدأ بـ 3D', '3D on top, then a normal page with photos and text': 'مشهد 3D في الأعلى، ثم صفحة عادية بالصور والنصوص', 'The whole site in 3D': 'موقع كامل بـ 3D', '3D from top to bottom, you fly through every room': '3D من البداية إلى النهاية، تحلّق فيه بين الغرف',
  'Only images': 'صور فقط', 'Only a film': 'فيلم فقط',
  '{n} image': 'صورة واحدة', '{n} images': '{n} صورة', 'One view of your project': 'مشهد واحد من مشروعك', '{e} each': '{e} للصورة', '{n} every month': '{n} كل شهر', 'For at least {n} months': 'لمدة {n} أشهر على الأقل', 'a month': 'شهريًا', 'In 4K, every format': 'بدقة 4K وبكل المقاسات',
  '{n} seconds': '{n} ثانية', '{n} to {n} seconds': 'من {n} إلى {n} ثانية', 'Reels and pitches': 'للريلز والعروض التقديمية', 'The launch film': 'فيلم الإطلاق', 'The full launch film': 'فيلم الإطلاق الكامل',
  '8 images, 30-second film, 3 reels': '8 صور وفيلم 30 ثانية و3 ريلز', '{n} images, {n}-second film, {n} reels': '{n} صورة وفيلم {n} ثانية و{n} ريلز', '{n} images, {n}-minute film, {n} reels': '{n1} صورة وفيلم من دقيقتين و{n3} ريلز', '{n} reels': '{n} ريلز',
  // الشريط السفلي
  'Apartments': 'الشقق', 'Rooms': 'الغرف', 'Towers': 'الأبراج', 'Twin towers': 'برجان توأمان', 'Different towers': 'أبراج مختلفة', 'One less': 'أنقص واحدًا', 'One more': 'أضف واحدًا', 'One tower': 'برج واحد', 'Two twin towers': 'برجان توأمان', 'Three different towers': 'ثلاثة أبراج مختلفة', 'Add the website': 'أضف الموقع الإلكتروني',
  'you save {e}': 'توفّر {e}', 'Price on your plans': 'السعر حسب مخططاتك', 'Send them and we write back with it': 'أرسلها لنا ونرسل لك السعر', 'Send us your plans': 'أرسل لنا مخططاتك',
  // الأسماء
  'Choose your floor': 'اختر طابقك', 'Walk-through house': 'منزل تتجوّل فيه', 'Website around our 3D': 'موقع حول الـ 3D', 'Website that starts in 3D': 'موقع يبدأ بـ 3D', 'Website all in 3D': 'موقع كامل بـ 3D', '{n} images every month': '{n} صورة كل شهر', '{n} seconds film': 'فيلم {n} ثانية', '{n} to {n} seconds film': 'فيلم من {n} إلى {n} ثانية',
  // ما تحصل عليه
  'You get': 'تحصل على', 'You get, for each tower': 'تحصل لكل برج على',
  'One house, outside and inside': 'منزل واحد من الخارج والداخل', 'The walk-through house, outside and inside': 'المنزل التفاعلي من الخارج والداخل', 'Up to {n} furnished rooms to walk through': 'حتى {n} غرف مفروشة للتجوّل داخلها', 'One link for phone, tablet and computer': 'رابط واحد للهاتف والجهاز اللوحي والكمبيوتر',
  'One tower, buyers pick the floor and the apartment': 'برج واحد، يختار فيه المشتري الطابق والشقة', 'The interactive tower, buyers pick the floor': 'البرج التفاعلي، يختار فيه المشتري الطابق', 'Up to 2 furnished apartments to walk through': 'حتى شقتين مفروشتين للتجوّل داخلهما', 'Up to {n} furnished apartments to walk through': 'حتى {n} شقق مفروشة للتجوّل داخلها', 'The view from every floor': 'الإطلالة من كل طابق', 'Available, reserved or sold, you change it yourself': 'متاح أو محجوز أو مباع، تغيّر الحالة بنفسك',
  'A {n}-second film with music': 'فيلم من {n} ثانية مع الموسيقى', '{n} images in 4K': '{n} صورة بدقة 4K', '{n} vertical reels for social media': '{n} ريلز عمودية لمنصات التواصل', 'The website around the 3D': 'الموقع الإلكتروني حول الـ 3D',
  'The interactive 3D made around your project': '3D تفاعلي مصمّم حول مشروعك', 'A link for your site and for WhatsApp': 'رابط لموقعك ولواتساب', 'Phone, tablet and computer': 'الهاتف والجهاز اللوحي والكمبيوتر',
  'Your texts and photos, our design': 'نصوصك وصورك وتصميمنا', 'Your own domain': 'نطاق خاص باسمك', 'Our interactive 3D inside the site, which has its own price': 'الـ 3D التفاعلي داخل الموقع، وله سعره الخاص', 'Your building in 3D on the first screen': 'مبناك بـ 3D في أول شاشة', 'Photos, text and contacts below, like a normal site': 'الصور والنصوص وبيانات التواصل في الأسفل، كأي موقع عادي', 'The whole project in 3D, from the first screen to the last': 'المشروع كله بـ 3D، من أول شاشة إلى آخرها', 'Photos, text and contacts that appear along the way': 'صور ونصوص وبيانات تواصل تظهر أثناء التصفّح',
  '{n}-second film': 'فيلم {n} ثانية', '{n}-minute film': 'فيلم من دقيقتين', 'The presentation': 'العرض التقديمي', 'Images in 4K, every format': 'صور بدقة 4K وبكل المقاسات', 'Music, editing and colour': 'الموسيقى والمونتاج والألوان', '4K, in every format you need': 'دقة 4K وبكل المقاسات التي تحتاجها', 'A free {n}-second clip of the best view': 'مقطع مجاني من {n} ثوانٍ لأجمل مشهد', 'A place kept for you, delivered in {n} hours': 'موعد محجوز لك وتسليم خلال {n} ساعة', 'The reels for social media': 'ريلز لمنصات التواصل', 'Made from your renders or from our images': 'نصنعه من صورك أو من صورنا',
  // المدة والدفع
  'Ready in': 'المدة', 'About {n} weeks': 'نحو {n} أسابيع', 'About {n} weeks each': 'نحو {n} أسابيع لكل برج', 'Within a week': 'خلال أسبوع', 'A week after the 3D': 'أسبوع بعد الـ 3D', '{n} days': '{n} أيام', '{n} week': 'أسبوع واحد', '{n} weeks': 'أسبوعان', 'Date agreed first': 'نتفق على الموعد أولًا', 'Date with the price': 'نرسل الموعد مع السعر',
  'Changes': 'التعديلات', '{n} rounds': 'جولتان', '{e} a month': '{e} شهريًا', '{e} a month each': '{e} شهريًا لكل برج', 'VAT': 'الضريبة', 'Not added': 'لا تُضاف',
  'How you pay': 'كيف تدفع', 'How you pay the first tower': 'كيف تدفع للبرج الأول', 'To start': 'عند البدء', 'When you see it in 3D': 'عندما تراه بـ 3D', 'When you see the first version': 'عندما ترى النسخة الأولى', 'On delivery': 'عند التسليم',
  // ما نحتاجه
  'What we need from you': 'ما نحتاجه منك', 'The floor plans, PDF or DWG': 'المخططات بصيغة PDF أو DWG', 'Photos of the look you want': 'صور للأسلوب الذي تريده', 'Your 3D file: Revit, IFC, FBX or GLB': 'ملف الـ 3D بصيغة Revit أو IFC أو FBX أو GLB', 'The floor plans, if they are not in it': 'المخططات، إن لم تكن داخل الملف', 'The renders, and the plans if they are not in the 3D': 'الصور النهائية، والمخططات إن لم تكن داخل الـ 3D', 'Logo and location': 'الشعار والموقع', 'The list of homes with prices, for a tower': 'قائمة الشقق مع الأسعار، إذا كان المشروع برجًا',
  'The plans, or a 3D model': 'المخططات أو نموذج 3D', 'Photos or renders, if you have them': 'صور أو تصاميم، إن توفّرت', 'Texts, photos and logo': 'النصوص والصور والشعار', 'The 3D or the plans of the building': 'نموذج الـ 3D أو مخططات المبنى', 'Floor plans, a 3D model or renders': 'المخططات أو نموذج 3D أو صور التصميم', 'The look you want, with reference photos': 'الأسلوب الذي تريده، مع صور توضّحه',
  // كيف يتكوّن السعر
  'How the price is made': 'كيف يتكوّن السعر', 'The 3D model of the house': 'نموذج 3D للمنزل', 'The 3D model of the building': 'نموذج 3D للمبنى', 'Style and materials': 'الأسلوب والمواد', 'First realistic views': 'أول المشاهد الواقعية', 'The interactive house, online': 'المنزل التفاعلي على الإنترنت', 'The interactive tower, online': 'البرج التفاعلي على الإنترنت', 'The interactive house, film, images and reels': 'المنزل التفاعلي والفيلم والصور والريلز', 'The interactive tower, film, images and reels': 'البرج التفاعلي والفيلم والصور والريلز',
  '{n} more room': 'غرفة إضافية', '{n} more apartment': 'شقة إضافية', 'The twin tower': 'البرج التوأم', 'Second tower, {n}% less': 'البرج الثاني، أقل بـ {n}%', 'Third tower, {n}% less': 'البرج الثالث، أقل بـ {n}%', 'The website': 'الموقع الإلكتروني', '{n}% off': 'خصم {n}%', '{e}, you have it': '{e}، موجود لديك',
  // من المفيد أن تعرف
  'Good to know': 'من المفيد أن تعرف',
  'A round means you send us all your notes together, and you can do it twice': 'الجولة تعني أن ترسل لنا كل ملاحظاتك دفعة واحدة، ويمكنك ذلك مرتين',
  'Hosting keeps your link online and fast, with technical support, and changes to the 3D are quoted apart': 'الاستضافة تُبقي رابطك سريعًا ومتاحًا دائمًا مع دعم فني، وأي تعديل على الـ 3D يُسعّر على حدة',
  'To run it offline or on your own server it is {e} once': 'لتشغيله دون إنترنت أو على خادمك الخاص تدفع {e} مرة واحدة',
  'You can try one floor first for {e}, ready in as little as {n} days, and it comes off the final price': 'يمكنك تجربة طابق واحد أولًا مقابل {e}، وقد يكون جاهزًا خلال يومين فقط، ونخصم المبلغ من السعر النهائي',
  'The other two are {e} each. You choose when each one starts and pay it only then': 'البرجان الآخران بـ {e} لكل منهما، وأنت تحدّد متى يبدأ كل برج ولا تدفع ثمنه إلا حينها',
  'The week starts when your texts and photos are with us': 'يبدأ الأسبوع عندما تصلنا نصوصك وصورك', 'The week starts when the interactive 3D is ready and your texts are with us': 'يبدأ الأسبوع عندما يجهز الـ 3D التفاعلي وتصلنا نصوصك',
  'We confirm the date before you pay': 'نؤكد لك الموعد قبل أن تدفع',
  // الرسالة
  'The message is already written, just send it': 'الرسالة جاهزة، ما عليك إلا إرسالها', 'Close': 'إغلاق',
  'A new project': 'مشروع جديد', 'Hi! I’d like a price for my project': 'مرحبًا! أود معرفة السعر لمشروعي', 'Here are my plans': 'هذه مخططاتي', 'Hi! I’d like': 'مرحبًا! أرغب في',
  'the complete 3D pack': 'باقة 3D الكاملة', 'an interactive 3D': '3D تفاعلي', 'for a tower': 'لبرج', 'for two twin towers': 'لبرجين توأمين', 'for three different towers': 'لثلاثة أبراج مختلفة', 'for a house': 'لمنزل', 'for a hotel or resort': 'لفندق أو منتجع', 'for villas and a masterplan': 'لمجمّع فلل', 'for a stadium or arena': 'لملعب أو صالة', 'for something different': 'لمشروع من نوع آخر',
  'a website around my interactive 3D': 'موقع حول الـ 3D التفاعلي الخاص بي', 'a website that starts in 3D': 'موقع يبدأ بـ 3D', 'a website all in 3D': 'موقع كامل بـ 3D',
  'one image': 'صورة واحدة', 'a {n}-second film': 'فيلم من {n} ثانية', 'a {n} to {n} second film': 'فيلم من {n} إلى {n} ثانية', 'the Essential pack, images and film,': 'باقة Essential، صور وفيلم،', 'the Signature pack, images and film,': 'باقة Signature، صور وفيلم،', 'the Flagship pack, images and film,': 'باقة Flagship، صور وفيلم،', 'for my project': 'لمشروعي',
  'What I have': 'ما لدي', 'Floor plans and photos of the style I like': 'المخططات وصور للأسلوب الذي أحبه', 'A 3D model and renders': 'نموذج 3D وصور نهائية', 'Rooms to walk through': 'الغرف التفاعلية', 'Apartments to walk through': 'الشقق التفاعلية', 'Inside': 'تشمل', 'Price on your page': 'السعر على موقعكم', 'from {e}': 'من {e}',
  'Here are my floor plans': 'هذه مخططاتي', 'Here are my floor plans and the photos': 'هذه مخططاتي والصور', 'Here is my 3D file': 'هذا ملف الـ 3D', 'Here are my 3D file and the renders': 'هذا ملف الـ 3D مع الصور النهائية', 'Here are my texts and photos': 'هذه نصوصي وصوري', 'Here are my plans and photos': 'هذه مخططاتي وصوري', 'Here are my plans, can you send me the price?': 'هذه مخططاتي، هل ترسلون لي السعر؟',
};
