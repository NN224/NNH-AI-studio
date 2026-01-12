# MCP Setup Guide - إعداد أدوات MCP

## شو هو MCP؟

MCP مثل "مفاتيح" بتعطي Claude قدرات إضافية. مثلاً:

- **Memory**: يتذكر أشياء بين الجلسات (مثل دفتر ملاحظات)
- **Fetch**: يقدر يشوف مواقع على الإنترنت
- **Filesystem**: يتعامل مع الملفات بشكل أفضل

## كيف تضيفهم؟

### الطريقة 1: من داخل Claude Code

اكتب هاي الأوامر بالترتيب:

```bash
# إضافة Memory MCP (للذاكرة الدائمة)
/mcp add memory -- npx -y @anthropics/mcp-server-memory

# إضافة Fetch MCP (للإنترنت)
/mcp add fetch -- npx -y @anthropics/mcp-server-fetch

# إضافة Filesystem MCP (للملفات)
/mcp add filesystem -- npx -y @anthropics/mcp-server-filesystem /Users/nabel/Projects/nnh-ai-studio
```

### الطريقة 2: يدوياً

أضف هذا لملف `~/.claude/settings.json`:

```json
{
  "mcpServers": {
    "memory": {
      "command": "npx",
      "args": ["-y", "@anthropics/mcp-server-memory"]
    },
    "fetch": {
      "command": "npx",
      "args": ["-y", "@anthropics/mcp-server-fetch"]
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@anthropics/mcp-server-filesystem",
        "/Users/nabel/Projects/nnh-ai-studio"
      ]
    }
  }
}
```

## شو الفائدة لكل واحد؟

| MCP            | الفائدة                       | مثال                                |
| -------------- | ----------------------------- | ----------------------------------- |
| **Memory**     | يحفظ معلومات مهمة بين الجلسات | "تذكر إنو نظام الإشعارات فيه مشكلة" |
| **Fetch**      | يقدر يشوف مواقع               | "شيك على الموقع إذا شغال"           |
| **Filesystem** | يتعامل مع ملفات كبيرة         | قراءة وكتابة ملفات بشكل أفضل        |

## بعد الإضافة

بعد ما تضيف MCP، أعد تشغيل Claude Code:

```bash
# اطلع من Claude Code
exit

# ارجع ادخل
claude
```

---

_ملاحظة: إذا ما اشتغل شي، قلي وبساعدك_
