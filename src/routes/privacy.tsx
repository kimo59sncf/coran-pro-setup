import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Règles de confidentialité — CoranProFree" },
      { name: "description", content: "Règles de confidentialité de CoranProFree : données locales, utilisation du microphone et services tiers." },
      { property: "og:title", content: "Règles de confidentialité — CoranProFree" },
      { property: "og:description", content: "CoranProFree ne collecte aucune donnée personnelle." },
    ],
  }),
  component: PrivacyPage,
});

const content = {
  fr: {
    title: "Règles de confidentialité",
    updated: "Dernière mise à jour : 1er janvier 2027",
    sections: [
      {
        h: "Résumé",
        p: "CoranProFree est une application de lecture, d'écoute et de mémorisation du Coran. Nous ne collectons et ne conservons aucune donnée personnelle. Seule la récitation guidée, facultative, utilise le microphone (voir « Microphone et récitation guidée »). Aucun compte n'est requis, aucune information n'est envoyée à nos serveurs à des fins d'identification ou de suivi.",
      },
      {
        h: "Données stockées sur votre appareil",
        p: "Vos préférences (langue, récitateur, taille du texte), vos favoris, votre progression de lecture et vos téléchargements audio sont enregistrés uniquement dans le stockage local de votre appareil. Ces données ne quittent jamais votre appareil et ne sont accessibles à personne d'autre. Vous pouvez les effacer à tout moment depuis Réglages → « Effacer mes données locales », ou en désinstallant l'application.",
      },
      {
        h: "Connexion Internet",
        p: "L'application contacte uniquement des serveurs de contenu pour afficher le texte du Coran, ses traductions et diffuser l'audio des récitations : l'API Islamic Network (api.alquran.cloud) et les serveurs audio officiels associés, ainsi que le relais audio de l'application hébergé sur coran-pro-setup.lovable.app. Ces requêtes transmettent uniquement les informations techniques nécessaires (adresse IP, comme toute connexion Internet) et ne contiennent aucune donnée personnelle vous concernant.",
      },
      {
        h: "Microphone et récitation guidée",
        p: "Le microphone est utilisé uniquement pendant la récitation guidée, après votre autorisation et seulement lorsque vous touchez le bouton micro ; l'écoute cesse quand vous l'arrêtez. Votre voix est transcrite par le service de reconnaissance vocale de votre appareil ou de votre navigateur (généralement Google sur Android, Apple sur iOS). Ce service peut traiter l'audio sur ses propres serveurs, selon ses propres règles de confidentialité. CoranProFree n'enregistre pas votre voix et ne la reçoit pas sur ses serveurs ; seuls vos résultats sont conservés, sur votre appareil. Vous pouvez refuser ou retirer cette autorisation à tout moment : le reste de l'application fonctionne sans elle.",
      },
      {
        h: "Données sensibles et partage avec des tiers",
        p: "L'application n'accède ni à vos contacts, ni à votre localisation, ni à vos photos, ni aux identifiants publicitaires. En dehors de la reconnaissance vocale décrite ci-dessus, aucune donnée n'est transmise à des tiers à des fins autres que l'affichage du contenu. Elle ne contient ni publicité, ni outil d'analyse ou de suivi. Aucune donnée n'est vendue ou louée.",
      },
      {
        h: "Enfants",
        p: "L'application convient à tous les âges. Nous ne collectons pas sciemment d'informations auprès d'enfants.",
      },
      {
        h: "Permissions",
        p: "Internet : afficher le texte, télécharger et écouter l'audio. Microphone : récitation guidée uniquement, avec votre accord. Sur Android également : notifications et service de lecture au premier plan, pour continuer l'écoute écran éteint et afficher les commandes de lecture.",
      },
      {
        h: "Modifications",
        p: "Toute évolution de ces règles sera publiée sur cette page, avec une date de mise à jour.",
      },
      {
        h: "Contact",
        p: "Pour toute question sur ces règles de confidentialité, contactez-nous via la page du développeur sur le Google Play Store ou l'App Store.",
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    updated: "Last updated: January 1, 2027",
    sections: [
      {
        h: "Summary",
        p: "CoranProFree is a Quran reading, listening and memorization app. We do not collect or keep any personal data. Only the optional guided recitation uses the microphone (see “Microphone and guided recitation”). No account is required and no information is sent to our servers for identification or tracking purposes.",
      },
      {
        h: "Data stored on your device",
        p: "Your preferences (language, reciter, text size), favorites, reading progress and audio downloads are stored only in your device's local storage. This data never leaves your device and is not accessible to anyone else. You can erase it at any time from Settings → “Clear my local data”, or by uninstalling the app.",
      },
      {
        h: "Internet connection",
        p: "The app only contacts content servers to display the Quran text, its translations and stream recitation audio: the Islamic Network API (api.alquran.cloud) and the associated official audio servers, plus the app's audio relay hosted at coran-pro-setup.lovable.app. These requests carry only the technical information required for any Internet connection (such as your IP address) and contain no personal data about you.",
      },
      {
        h: "Microphone and guided recitation",
        p: "The microphone is used only during guided recitation, with your permission and only when you tap the mic button; listening ends when you stop it. Your voice is transcribed by the speech recognition service of your device or browser (usually Google on Android, Apple on iOS). That service may process the audio on its own servers under its own privacy policy. CoranProFree does not record your voice or receive it on its servers; only your results are kept, on your device. You can refuse or withdraw this permission at any time: the rest of the app works without it.",
      },
      {
        h: "Sensitive data and third-party sharing",
        p: "The app does not access your contacts, location, photos or advertising identifiers. Apart from the speech recognition described above, no data is sent to third parties for any purpose other than displaying content. It contains no advertising and no analytics or tracking tools. No data is sold or rented.",
      },
      {
        h: "Children",
        p: "The app is suitable for all ages. We do not knowingly collect information from children.",
      },
      {
        h: "Permissions",
        p: "Internet: display the text, download and play audio. Microphone: guided recitation only, with your consent. On Android also: notifications and a foreground playback service, to keep audio playing with the screen off and show playback controls.",
      },
      {
        h: "Changes",
        p: "Any changes to this policy will be published on this page with an updated date.",
      },
      {
        h: "Contact",
        p: "For any question about this privacy policy, contact us through the developer page on the Google Play Store or the App Store.",
      },
    ],
  },
  ar: {
    title: "سياسة الخصوصية",
    updated: "آخر تحديث: ١ يناير ٢٠٢٧",
    sections: [
      {
        h: "ملخص",
        p: "تطبيق CoranProFree لقراءة القرآن الكريم والاستماع إليه وحفظه. لا نجمع أي بيانات شخصية ولا نحتفظ بها. التلاوة الموجَّهة الاختيارية وحدها تستخدم الميكروفون (انظر «الميكروفون والتلاوة الموجَّهة»). لا حاجة لأي حساب، ولا تُرسل أي معلومات إلى خوادمنا لأغراض التعريف أو التتبع.",
      },
      {
        h: "البيانات المخزنة على جهازك",
        p: "تُحفظ تفضيلاتك (اللغة، القارئ، حجم الخط) ومفضلاتك وتقدمك في القراءة وتنزيلاتك الصوتية في التخزين المحلي لجهازك فقط. لا تغادر هذه البيانات جهازك أبدًا ولا يصل إليها أي شخص آخر. يمكنك مسحها في أي وقت من الإعدادات ← «مسح بياناتي المحلية» أو بإلغاء تثبيت التطبيق.",
      },
      {
        h: "الاتصال بالإنترنت",
        p: "يتصل التطبيق فقط بخوادم المحتوى لعرض نص القرآن وترجماته وبث التلاوات الصوتية: واجهة Islamic Network (api.alquran.cloud) وخوادم الصوت الرسمية المرتبطة بها، إضافة إلى خادم ترحيل الصوت الخاص بالتطبيق على coran-pro-setup.lovable.app. لا تنقل هذه الطلبات سوى المعلومات التقنية اللازمة لأي اتصال بالإنترنت (مثل عنوان IP) ولا تتضمن أي بيانات شخصية عنك.",
      },
      {
        h: "الميكروفون والتلاوة الموجَّهة",
        p: "يُستخدم الميكروفون أثناء التلاوة الموجَّهة فقط، بعد إذنك وعند لمس زر الميكروفون، ويتوقف الاستماع عند إيقافه. تُحوَّل تلاوتك إلى نص بواسطة خدمة التعرف على الكلام في جهازك أو متصفحك (عادةً Google على أندرويد وApple على iOS)، وقد تعالج هذه الخدمة الصوت على خوادمها وفق سياسة الخصوصية الخاصة بها. لا يسجل CoranProFree صوتك ولا يستقبله على خوادمه، وتُحفظ نتائجك على جهازك فقط. يمكنك رفض هذا الإذن أو سحبه في أي وقت، وتعمل بقية التطبيق من دونه.",
      },
      {
        h: "البيانات الحساسة والمشاركة مع الغير",
        p: "لا يصل التطبيق إلى جهات الاتصال أو الموقع أو الصور أو معرّفات الإعلانات. وباستثناء التعرف على الكلام الموضح أعلاه، لا تُرسل أي بيانات إلى الغير لغرض غير عرض المحتوى. لا يحتوي على إعلانات ولا على أدوات تحليل أو تتبع. لا تُباع أي بيانات ولا تُؤجَّر.",
      },
      {
        h: "الأطفال",
        p: "التطبيق مناسب لجميع الأعمار. ولا نجمع عن قصد أي معلومات من الأطفال.",
      },
      {
        h: "الأذونات",
        p: "الإنترنت: عرض النص وتنزيل الصوت وتشغيله. الميكروفون: للتلاوة الموجَّهة فقط وبموافقتك. وعلى أندرويد أيضًا: الإشعارات وخدمة تشغيل في المقدمة لمواصلة الاستماع والشاشة مطفأة وعرض أزرار التحكم.",
      },
      {
        h: "التعديلات",
        p: "سيُنشر أي تعديل على هذه السياسة في هذه الصفحة مع تاريخ محدَّث.",
      },
      {
        h: "الاتصال",
        p: "لأي سؤال حول سياسة الخصوصية هذه، تواصل معنا عبر صفحة المطوّر على Google Play أو App Store.",
      },
    ],
  },
} as const;

function PrivacyPage() {
  const { lang } = useT();
  const c = content[lang];
  return (
    <div>
      <PageHeader title={c.title} />
      <div className="space-y-4 px-5">
        <p className="text-sm text-muted-foreground">{c.updated}</p>
        {c.sections.map((s) => (
          <section key={s.h} className="rounded-2xl border bg-card p-4">
            <h2 className="mb-2 text-lg font-semibold">{s.h}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
