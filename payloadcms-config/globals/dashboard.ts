import type { GlobalConfig } from "payload";
import { ROLE_OPTIONS, loggedIn, management, words } from "../collections/shared.ts";

export const Assistant: GlobalConfig = {
  slug: "assistant",
  label: { en: "Assistant", ar: "المساعد" },
  admin: {
    group: { en: "Configuration", ar: "الإعدادات" },
    description: {
      en: "The in-app helper: its name, what the business is, and who it talks to.",
      ar: "المساعد داخل التطبيق: اسمه، وطبيعة العمل، ومن يحادثه.",
    },
  },
  access: { read: loggedIn, update: management },
  fields: [
    {
      name: "name",
      type: "text",
      label: { en: "Name", ar: "الاسم" },
      required: true,
      defaultValue: "Assistant",
      admin: {
        description: {
          en: "What the helper calls itself in the chat panel.",
          ar: "الاسم الذي يسمّي به المساعد نفسه في لوحة المحادثة.",
        },
        placeholder: { en: "e.g. Captain", ar: "مثال: الكابتن" },
      },
    },
    {
      name: "business",
      type: "text",
      localized: true,
      label: { en: "What the business is", ar: "طبيعة العمل" },
      admin: {
        description: {
          en: "One phrase the AI prompts use to describe the business.",
          ar: "عبارة واحدة تصف بها أوامر الذكاء الاصطناعي العمل.",
        },
        placeholder: { en: "e.g. a ship chandler in Egypt", ar: "مثال: مورّد سفن في مصر" },
      },
    },
    {
      name: "ask",
      type: "text",
      label: { en: "Question endpoint", ar: "نقطة الأسئلة" },
      defaultValue: "/ask",
      admin: {
        description: {
          en: "POST endpoint that answers business questions from records.",
          ar: "نقطة POST تجيب عن أسئلة العمل من السجلات.",
        },
        placeholder: { en: "e.g. /ask", ar: "مثال: /ask" },
      },
    },
    {
      name: "roleNotes",
      type: "array",
      label: { en: "What each role does", ar: "ما يفعله كل دور" },
      admin: {
        description: {
          en: "A short job description per role, so answers fit who is asking.",
          ar: "وصف وظيفي قصير لكل دور، لتناسب الإجابات السائل.",
        },
      },
      fields: [
        {
          name: "role",
          type: "select",
          label: { en: "Role", ar: "الدور" },
          options: ROLE_OPTIONS,
          required: true,
          admin: {
            description: { en: "The role this note describes.", ar: "الدور الذي تصفه هذه الملاحظة." },
            placeholder: words({ en: "Pick a role", ar: "اختر دورًا" }),
          },
        },
        {
          name: "note",
          type: "textarea",
          label: { en: "Note", ar: "ملاحظة" },
          localized: true,
          required: true,
          admin: {
            description: { en: "What this role does day to day.", ar: "ما يفعله هذا الدور يوميًا." },
            placeholder: {
              en: "e.g. Sales prices quotes and follows up with captains.",
              ar: "مثال: المبيعات تسعّر العروض وتتابع مع القباطنة.",
            },
          },
        },
        {
          name: "suggestions",
          type: "text",
          localized: true,
          hasMany: true,
          label: { en: "Starter questions", ar: "أسئلة البداية" },
          admin: {
            description: {
              en: "Offered when someone in this role opens the helper.",
              ar: "تُعرض عندما يفتح شخص بهذا الدور المساعد.",
            },
            placeholder: { en: "e.g. Which quotes expire this week?", ar: "مثال: أي العروض تنتهي هذا الأسبوع؟" },
          },
        },
      ],
    },
    {
      name: "suggestions",
      type: "text",
      localized: true,
      hasMany: true,
      label: { en: "Starter questions (other roles)", ar: "أسئلة البداية (الأدوار الأخرى)" },
      admin: {
        description: {
          en: "Offered to roles without starter questions of their own.",
          ar: "تُعرض للأدوار التي ليس لها أسئلة بداية خاصة.",
        },
        placeholder: { en: "e.g. What needs my attention today?", ar: "مثال: ما الذي يحتاج انتباهي اليوم؟" },
      },
    },
    {
      type: "collapsible",
      label: { en: "How the helper reads requests", ar: "كيف يقرأ المساعد الطلبات" },
      admin: { initCollapsed: true },
      fields: [
        {
          name: "mainRecord",
          type: "text",
          label: { en: "Main record collection", ar: "مجموعة السجل الرئيسي" },
          admin: {
            description: {
              en: "Where status questions look records up first, as a collection slug.",
              ar: "حيث تبحث أسئلة الحالة عن السجلات أولًا، كمعرّف مجموعة.",
            },
            placeholder: { en: "e.g. cases", ar: "مثال: cases" },
          },
        },
        {
          name: "recordPattern",
          type: "text",
          label: { en: "Record number pattern", ar: "نمط رقم السجل" },
          admin: {
            description: {
              en: "What record numbers look like, as a regular expression.",
              ar: "شكل أرقام السجلات، كتعبير نمطي.",
            },
            placeholder: { en: "e.g. GS-[A-Z]+-\\d+", ar: "مثال: GS-[A-Z]+-\\d+" },
          },
        },
        {
          name: "businessKeywords",
          type: "text",
          hasMany: true,
          label: { en: "Business words", ar: "كلمات العمل" },
          admin: {
            description: {
              en: "Words or word starts that make a message a question for the records.",
              ar: "كلمات أو بدايات كلمات تجعل الرسالة سؤالًا للسجلات.",
            },
            placeholder: { en: "e.g. approv", ar: "مثال: approv" },
          },
        },
        {
          name: "examples",
          type: "array",
          label: { en: "Example requests", ar: "أمثلة الطلبات" },
          admin: {
            description: { en: "One or two requests per kind of question.", ar: "طلب أو طلبان لكل نوع من الأسئلة." },
          },
          custom: {
            about: {
              en: "The on-device model follows examples better than rules, so show it real requests.",
              ar: "النموذج على الجهاز يتبع الأمثلة أفضل من القواعد، فأرِه طلبات حقيقية.",
            },
          },
          fields: [
            {
              type: "row",
              fields: [
                {
                  name: "question",
                  type: "text",
                  label: { en: "Question", ar: "السؤال" },
                  required: true,
                  admin: {
                    width: "50%",
                    description: { en: "What someone might type.", ar: "ما قد يكتبه شخص." },
                    placeholder: { en: "e.g. Status of GS-RFQ-1042", ar: "مثال: حالة GS-RFQ-1042" },
                  },
                },
                {
                  name: "kind",
                  type: "select",
                  label: { en: "Kind", ar: "النوع" },
                  required: true,
                  admin: {
                    width: "25%",
                    description: { en: "Which tool answers it.", ar: "الأداة التي تجيب عنه." },
                    placeholder: words({ en: "Pick a kind", ar: "اختر نوعًا" }),
                  },
                  options: [
                    { label: { en: "Open a page", ar: "فتح صفحة" }, value: "open_page" },
                    { label: { en: "What's on screen", ar: "ما على الشاشة" }, value: "what_is_on_screen" },
                    { label: { en: "My day", ar: "يومي" }, value: "my_day" },
                    { label: { en: "Record status", ar: "حالة السجل" }, value: "record_status" },
                    { label: { en: "Find", ar: "بحث" }, value: "find" },
                    { label: { en: "Ask the records", ar: "اسأل السجلات" }, value: "ask_records" },
                    { label: { en: "Platform guide", ar: "دليل المنصة" }, value: "platform_guide" },
                  ],
                },
                {
                  name: "argument",
                  type: "text",
                  label: { en: "What the tool gets", ar: "ما تتلقاه الأداة" },
                  admin: {
                    width: "25%",
                    description: { en: "The value passed to the tool.", ar: "القيمة الممررة إلى الأداة." },
                    placeholder: { en: "e.g. GS-RFQ-1042", ar: "مثال: GS-RFQ-1042" },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
