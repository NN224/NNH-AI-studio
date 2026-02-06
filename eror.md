Last login: Fri Feb  6 01:01:21 on ttys004
➜  nnh-ai-studio git:(upgrade-2026) ✗ pnpm run lint

> nnh-ai-studio@1.1.0-beta lint /Users/nabel/Projects/nnh-ai-studio
> eslint .


/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/embeddings/page.tsx
   6:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  23:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/health/[component]/page.tsx
   47:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  111:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  124:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  137:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  143:43  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  224:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  298:24  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  302:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/health/page.tsx
  12:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/jobs/page.tsx
  17:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  87:1   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/layout.tsx
  14:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  33:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  73:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/page.tsx
   23:16  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   74:34  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  119:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/revenue/page.tsx
  33:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  42:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  70:43  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  80:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/settings/alerts/page.tsx
  18:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  24:30  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/subscriptions/[id]/page.tsx
   32:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   39:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   64:43  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   79:39  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   92:43  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  100:35  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  110:40  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  150:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  159:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/subscriptions/page.tsx
   41:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   48:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   53:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   63:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   86:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  104:43  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  119:39  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:43  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  140:35  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  311:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/users/[id]/page.tsx
   37:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   66:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  133:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  255:31  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/admin/users/page.tsx
  19:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  21:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-header.tsx
   99:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  124:37  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  127:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  128:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  132:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  136:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  136:21  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-interface.tsx
   89:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  147:22  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  148:19  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  153:12  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  169:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  178:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  191:33  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  249:33  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  273:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-messages.tsx
  62:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  93:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/chat/chat-sidebar.tsx
   84:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  135:12  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  167:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  194:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  197:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  198:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  201:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  205:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  205:21  warning  Unexpected value in conditional. A boolean expression is required                                                                                                   @typescript-eslint/strict-boolean-expressions
  208:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  221:35  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  230:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  233:36  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  299:29  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/compact-footer.tsx
  7:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/location-header.tsx
  15:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  26:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  48:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  69:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  75:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  98:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/system-status.tsx
  64:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  70:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  74:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  77:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_components/tabs-navigation.tsx
  107:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/_hooks/use-chat-management.ts
   65:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  178:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  193:9   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  199:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  230:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  254:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  289:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  318:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  340:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  347:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  386:22  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  389:22  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  442:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  446:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  456:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  485:9   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  496:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  531:29  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  540:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/attributes/page.tsx
  105:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  173:25  warning  Unexpected value in conditional. A boolean expression is required                                                                                                   @typescript-eslint/strict-boolean-expressions
  203:27  warning  Unexpected value in conditional. A boolean expression is required                                                                                                   @typescript-eslint/strict-boolean-expressions
  272:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  281:16  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  369:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  408:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  412:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  428:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  433:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  438:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  449:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  450:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  459:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  469:23  warning  Unexpected value in conditional. A boolean expression is required                                                                                                   @typescript-eslint/strict-boolean-expressions
  496:16  warning  Unexpected value in conditional. A boolean expression is required                                                                                                   @typescript-eslint/strict-boolean-expressions
  500:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  510:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  532:28  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  599:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  676:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  683:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  691:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  713:21  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/error.tsx
  16:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  58:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/competitors/add-competitor-dialog.tsx
   36:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   49:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   66:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   76:30  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   77:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   89:29  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   97:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  134:25  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  138:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  207:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  207:50  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/competitors/competitor-card.tsx
  27:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  45:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  58:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  99:21  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/competitors/competitors-error-boundary.tsx
   41:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   73:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   78:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   82:11  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   99:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  125:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/competitors/competitors-section.tsx
   43:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   72:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   88:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  118:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  124:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  128:57  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  141:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  179:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-header.tsx
  58:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-chart.tsx
   58:54  warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
   79:10  warning  Unexpected object value in conditional. The condition is always true                         @typescript-eslint/strict-boolean-expressions
  229:21  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions
  230:16  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions
  234:8   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/performance-section.tsx
   87:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  159:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  211:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  273:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  298:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  324:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  341:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  363:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  364:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  366:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  461:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  668:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/predictions-widget.tsx
   46:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   65:32  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   81:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   84:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  105:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  107:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  209:28  warning  Unexpected nullable number value in array predicate return type. Please handle the nullish/zero/NaN cases explicitly                                                @typescript-eslint/strict-boolean-expressions
  209:35  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/geo-grid-card.tsx
  104:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  131:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  173:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  208:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  245:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  274:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  293:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  309:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  338:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  341:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  347:35  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  367:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  371:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  409:22  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  433:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  443:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  491:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  502:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  541:29  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/geo-grid-setup.tsx
   62:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  100:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  139:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  235:14  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  242:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  270:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  283:10  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  419:21  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  440:21  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/keywords-table.tsx
   68:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  102:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  163:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  192:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  228:58  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  251:51  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  252:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  262:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  263:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  263:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  278:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  406:27  warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  418:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  496:40  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/rank-tracking-section.tsx
   37:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   84:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  110:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  141:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  196:29  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  222:17  warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/search-keywords-card.tsx
   90:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  167:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  204:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  224:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  253:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  271:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  284:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  286:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  313:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/reports/report-settings-dialog.tsx
   31:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   42:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   50:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   61:31  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  167:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  169:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  172:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  184:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/section-tabs.tsx
  36:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  70:72  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/shared/export-menu.tsx
   32:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   42:36  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   64:36  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  135:35  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  139:35  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_components/stats-cards.tsx
   42:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   67:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  113:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  143:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  174:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  237:7   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  241:18  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  242:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  248:10  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  294:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/_hooks/use-insights-state.ts
   26:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   74:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  111:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  136:39  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  158:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  160:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/error.tsx
  20:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  33:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  64:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx
  37:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  92:21  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/loading.tsx
  7:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/insights/page.tsx
   65:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   78:90  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   82:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  117:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/layout.tsx
  35:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/loading.tsx
  18:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/media/media-client.tsx
   47:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   58:45  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   64:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  102:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  108:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  159:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  162:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  182:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  206:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  230:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  296:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  324:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  336:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  363:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  374:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  380:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  389:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  409:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  444:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  451:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  532:35  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  595:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  596:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/media/page.tsx
  22:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/ActionItems.tsx
   78:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   99:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  102:28  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  114:27  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  126:35  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  161:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  166:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  168:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  186:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  209:23  warning  Promise-returning function provided to attribute where a void return was expected                     @typescript-eslint/no-misused-promises
  276:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  288:28  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  301:27  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  326:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  329:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  339:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  344:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  345:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  345:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  352:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  352:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  397:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/DailyBriefCard.tsx
   53:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   97:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  161:31  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  187:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  207:46  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  226:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  298:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  308:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  437:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/EmptyStateOnboarding.tsx
  68:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  84:17  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/NotificationSettings.tsx
   61:57  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   82:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  118:49  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  128:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  156:26  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/OverviewErrorBoundary.tsx
   43:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   85:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   90:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   94:11  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  111:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  137:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/ProfileHealthScore.tsx
  187:1   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  203:36  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  209:41  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  291:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  312:44  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/QuickActions.tsx
   42:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  109:24  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/TonightsBrief.tsx
   85:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   96:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  242:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  256:21  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/ai-learning-indicator.tsx
   33:76  warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
   80:8   warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
  106:8   warning  Unexpected object value in conditional. The condition is always true                         @typescript-eslint/strict-boolean-expressions
  133:44  warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
  140:47  warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
  171:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions
  181:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/overview-content.tsx
   86:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  136:26  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/overview-header.tsx
  28:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/overview-sidebar.tsx
   83:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  109:22  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  110:19  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/_components/skeletons.tsx
   13:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   31:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   56:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   82:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  100:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  138:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/overview-client.tsx
   91:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  161:9   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  163:17  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  227:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  283:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  325:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  333:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  368:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  393:40  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  445:48  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  462:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  477:63  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  493:46  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  506:45  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/overview/page.tsx
   54:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  100:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  133:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/page.tsx
  53:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/posts/page.tsx
  20:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/posts/posts-client.tsx
  189:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  231:7   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  273:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  284:5   warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  285:23  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  301:10  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  367:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  374:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  390:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  432:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  470:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  491:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  504:36  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  506:48  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  508:5   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  518:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  529:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  575:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  608:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  613:54  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  617:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  621:23  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  623:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  629:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  632:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  640:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  653:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  759:26  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/basic-info-section.tsx
   32:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   41:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   42:42  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   44:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   44:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   57:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   58:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   60:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   60:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   82:31  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   86:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   87:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   97:27  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   98:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   99:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  101:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  101:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  154:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  175:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  251:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  268:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  282:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/branding-section.tsx
   20:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   46:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   55:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   76:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  128:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/description-section.tsx
   70:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   80:50  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   85:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   91:6   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   98:5   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  102:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  106:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  117:31  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  125:27  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  126:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  185:31  warning  Promise-returning function provided to attribute where a void return was expected                     @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/hours-section.tsx
  120:13  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  156:8   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  207:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  209:9   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  284:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  323:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  355:40  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  372:5   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  384:40  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  394:64  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  406:50  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  424:59  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  430:28  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  444:41  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  448:71  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  455:31  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  460:21  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  468:27  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  711:8   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  753:25  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  798:12  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  812:23  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  818:22  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/location-section.tsx
   72:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
   76:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   80:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  101:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  112:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  139:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  151:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  174:34  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  196:26  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  220:46  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  222:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  226:51  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  238:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  243:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  260:27  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  294:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  294:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  407:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  422:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  422:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/section-wrapper.tsx
   28:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   45:26  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   46:29  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   47:33  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   48:10  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   78:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  121:27  warning  Promise-returning function provided to attribute where a void return was expected                     @typescript-eslint/no-misused-promises
  171:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  177:12  warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/components/social-section.tsx
   71:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   97:31  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  105:27  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/hooks/use-profile-data.ts
  116:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  151:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  187:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  187:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  219:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/profile/page.tsx
  29:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  46:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  61:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  72:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx
   85:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  118:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  185:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  201:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  207:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  216:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  235:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  315:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  320:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  331:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  336:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  357:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  362:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  369:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  390:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  412:45  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  424:44  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  436:33  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  467:44  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  485:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  518:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  543:56  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  601:5   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  630:53  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  633:24  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  764:29  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  783:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  831:50  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  905:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  918:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/settings/page.tsx
  17:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/[id]/settings/settings-client.tsx
  103:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  131:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  188:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  249:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  273:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  277:41  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  286:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  296:44  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  304:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  314:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  318:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  331:41  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  336:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  558:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  768:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  786:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  805:19  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  867:25  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/error.tsx
  15:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  62:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/loading.tsx
  3:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/locations/page.tsx
  10:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/code/page.tsx
   49:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   54:29  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   70:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
   73:52  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   87:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   91:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   99:42  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  105:49  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  107:12  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  136:25  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  149:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  149:69  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  154:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  156:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  161:17  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  163:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  171:66  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  172:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  174:30  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  181:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  190:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  195:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  204:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  218:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  232:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  279:32  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  306:34  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  322:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  355:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  361:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/data/page.tsx
   99:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  104:29  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  120:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  123:44  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  146:42  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  152:58  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  155:14  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  163:58  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  166:14  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  199:19  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  216:27  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  221:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  223:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  241:63  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  243:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  245:30  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  257:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  269:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  283:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  295:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  307:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  319:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  468:33  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  514:35  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  530:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  564:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/ai/page.tsx
   29:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   30:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   38:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   39:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   53:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   57:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   82:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   88:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  101:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  139:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  306:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  316:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  359:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/database/page.tsx
   29:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   30:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   38:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   39:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   53:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   57:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   82:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   88:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  101:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  139:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  306:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  316:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  359:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/enhanced/page.tsx
   28:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   29:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   36:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   37:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   51:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   55:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   80:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   86:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   99:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  130:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  137:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  304:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  314:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  357:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/google/page.tsx
   29:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   30:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   38:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   39:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   53:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   57:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   82:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   88:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  101:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  139:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  287:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  297:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  340:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/performance/page.tsx
   28:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   29:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   36:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   37:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   51:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   55:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   80:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   86:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   99:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  130:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  137:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  304:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  314:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  357:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/security/page.tsx
   28:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   29:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   36:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   37:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   51:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   55:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   80:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   86:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   99:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  130:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  137:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  304:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  314:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  357:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/diagnostics/sync/page.tsx
   29:54  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   30:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   38:61  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   39:36  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   53:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   57:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   82:41  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   88:66  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  101:67  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  139:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  306:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  316:43  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  359:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/errors/errors-page-client.tsx
   61:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   73:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   97:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  102:49  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  112:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  113:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  116:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  117:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  134:35  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  161:34  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  185:53  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  193:33  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  199:41  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  207:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  253:27  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  294:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  302:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  443:58  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  475:34  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  521:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  558:17  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  596:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/errors/page.tsx
  9:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/eslint/page.tsx
   48:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   54:41  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   71:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
   78:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   84:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
   85:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   94:52  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  102:42  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  108:49  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  110:12  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  116:49  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  118:12  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  150:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  158:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  179:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  181:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  186:17  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  188:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  196:66  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  197:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  199:30  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  257:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  310:34  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  337:34  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  353:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  362:20  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  378:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  388:39  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/health/page.tsx
   26:16  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   31:34  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   55:33  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   79:49  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   87:34  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   90:47  warning  Unexpected value in conditional. A boolean expression is required                  @typescript-eslint/strict-boolean-expressions
  123:21  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  135:21  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  175:35  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  225:41  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  265:31  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  269:31  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/integrations/page.tsx
   88:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   93:29  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  110:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  112:34  warning  Promise returned in function argument where a void return was expected                                                                                              @typescript-eslint/no-misused-promises
  113:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  116:42  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  122:63  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  124:12  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  160:27  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  179:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  181:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  186:17  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  188:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  196:66  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  197:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  199:30  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  206:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  212:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  220:27  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  226:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  234:27  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  240:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  254:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  372:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  373:43  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  423:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  432:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  433:43  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  484:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/layout.tsx
  112:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/owner-dashboard-client.tsx
   52:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   81:31  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   85:9   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
   93:42  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   99:42  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  201:16  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  207:18  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  211:38  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  228:63  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  230:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  234:25  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  235:24  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  251:63  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  253:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  257:24  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  275:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  342:9   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  356:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  380:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  387:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  396:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  405:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  414:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  423:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/owner/page.tsx
  13:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/page.tsx
  7:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/semantic-search/page.tsx
   7:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  24:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/dashboard/settings/page.tsx
   5:1   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  56:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/layout-client.tsx
  17:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/(dashboard)/layout.tsx
  10:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  51:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  51:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/about/page.tsx
  8:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/actions/admin/alerts.ts
  21:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  50:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/admin/health-checks.ts
   24:5   warning  Unexpected console statement                                                                       no-console
  123:5   warning  Unexpected console statement                                                                       no-console
  197:42  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  228:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  228:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/admin/revenue.ts
   29:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  210:24  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  218:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  222:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  240:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  305:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  309:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  358:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  362:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  410:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  414:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  431:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  455:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  481:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  485:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  530:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/admin/users.ts
   47:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  229:28  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  261:46  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  440:28  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  583:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  668:13  warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions
  671:34  warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions
  676:15  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/ai-description.ts
   82:47  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  190:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  190:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  201:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  204:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  232:9   warning  Unexpected console statement                                                                       no-console
  236:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  298:17  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/ai-learning.ts
  255:5   warning  Unexpected console statement                                                                       no-console
  269:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  279:7   warning  Unexpected console statement                                                                       no-console
  290:9   warning  Unexpected console statement                                                                       no-console
  368:7   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/app/actions/ai-reply.ts
  50:19  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  52:42  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/analytics/advanced/anomalies.ts
  272:23  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/attributes.ts
   71:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   77:27  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  141:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  176:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  176:42  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  183:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  184:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  267:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  358:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  362:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  384:11  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  507:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  522:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/auth.ts
  242:5   warning  Unexpected console statement                                                                          no-console
  250:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  250:34  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  257:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  257:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  261:28  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  303:5   warning  Unexpected console statement                                                                          no-console
  341:10  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  375:5   warning  Unexpected console statement                                                                          no-console
  399:5   warning  Unexpected console statement                                                                          no-console
  509:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/brand-dna.ts
   93:9   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  109:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  178:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  216:9   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  253:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  276:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  286:27  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/chat.ts
  154:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  245:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  298:7   warning  Unexpected console statement                                                                       no-console
  310:7   warning  Unexpected console statement                                                                       no-console
  423:14  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  468:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  471:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/competitors.ts
   48:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   48:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  118:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  119:29  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/daily-brief.ts
   48:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   49:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   59:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   60:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   61:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
   62:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   69:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  106:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  107:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  108:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  109:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  115:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  156:5   warning  Unexpected console statement                                                                          no-console
  183:10  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  217:5   warning  Unexpected console statement                                                                          no-console
  226:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  242:5   warning  Unexpected console statement                                                                          no-console
  251:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  268:5   warning  Unexpected console statement                                                                          no-console
  273:5   warning  Unexpected console statement                                                                          no-console

/Users/nabel/Projects/nnh-ai-studio/app/actions/dashboard-bridge.ts
   82:9   warning  Unexpected console statement                                                                       no-console
   89:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  181:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  238:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  244:11  warning  Unexpected console statement                                                                       no-console
  308:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  345:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/dna-versions.ts
   84:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
  133:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
  149:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/geo-grid.ts
  179:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  203:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  246:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  300:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  309:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  322:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  323:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  326:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  327:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  330:21  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  331:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  334:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  335:24  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  339:32  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  340:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  343:32  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  344:32  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  347:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  360:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  396:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  397:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  398:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  399:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  400:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  401:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  471:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/improvement-plans.ts
  58:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
  68:24  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
  98:9   warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/insights.ts
  218:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  271:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  318:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  367:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  422:36  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  455:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/knowledge-base.ts
  186:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  253:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  555:8   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  568:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  586:48  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  587:63  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  653:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  663:53  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  674:23  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  681:12  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  686:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  689:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  690:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  691:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  692:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  699:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  700:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  703:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/location-settings.ts
  216:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
  233:21  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
  241:18  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
  291:10  warning  Unexpected object value in conditional. The condition is always true                        @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/locations.ts
  409:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  436:27  error    Expected '!==' and instead saw '!='                                                                eqeqeq
  901:18  error    Expected '===' and instead saw '=='                                                                eqeqeq

/Users/nabel/Projects/nnh-ai-studio/app/actions/media.ts
   89:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  117:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  222:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  241:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  246:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  249:33  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  319:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  368:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  369:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/notification-preferences.ts
  44:9  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  91:9  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/notification-settings.ts
   61:5   warning  Unexpected console statement                                          no-console
   73:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
   83:29  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
  125:5   warning  Unexpected console statement                                          no-console
  142:9   warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions
  168:5   warning  Unexpected console statement                                          no-console

/Users/nabel/Projects/nnh-ai-studio/app/actions/overview.ts
  141:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  146:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  215:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  220:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  292:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  297:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  387:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/owner/advanced-code-audit.ts
    74:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   362:48  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  1521:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/owner/code-audit.ts
   58:27  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
   62:19  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
  251:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
  264:49  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/owner/owner-health.ts
    98:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
    99:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
    99:35  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   300:52  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   328:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   369:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   369:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   435:10  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   531:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   531:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   608:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   649:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   691:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   691:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   718:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   718:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   772:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   775:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   775:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  1365:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/owner/sentry.ts
  66:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  66:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  66:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  81:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/performance.ts
   55:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:7   warning  Unexpected console statement                                                                       no-console
  136:5   warning  Unexpected console statement                                                                       no-console
  168:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  313:7   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/app/actions/post-templates.ts
   90:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  127:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  134:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  139:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  200:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  271:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/posts.ts
  138:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  139:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  140:19  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  156:59  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  246:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  268:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  284:41  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  300:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  382:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  418:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  535:23  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  541:24  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  551:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/public-chat.ts
   75:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   77:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   78:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   86:47  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   92:41  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  103:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  114:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  198:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/reviews.ts
   86:3   warning  Unexpected console statement                                                                       no-console
  171:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  229:5   warning  Unexpected console statement                                                                       no-console
  260:5   warning  Unexpected console statement                                                                       no-console
  304:7   warning  Unexpected console statement                                                                       no-console
  339:5   warning  Unexpected console statement                                                                       no-console
  392:7   warning  Unexpected console statement                                                                       no-console
  506:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  571:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/search.ts
   62:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  116:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  118:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  133:30  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  139:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/stripe.ts
   54:5   warning  Unexpected console statement                                                                       no-console
   64:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   65:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  101:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  105:7   warning  Unexpected console statement                                                                       no-console
  135:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  141:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  166:5   warning  Unexpected console statement                                                                       no-console
  181:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  190:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  191:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  193:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  201:7   warning  Unexpected console statement                                                                       no-console
  228:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  234:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/actions/sync-enhanced.ts
   71:5   warning  Unexpected console statement                                                                       no-console
   96:7   warning  Unexpected console statement                                                                       no-console
  133:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  151:22  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  178:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  200:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  256:23  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  265:17  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  282:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  290:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  411:19  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  442:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  452:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  484:28  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  502:19  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  530:5   warning  Unexpected console statement                                                                       no-console
  551:7   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/app/api/admin/revenue/by-period/route.ts
   7:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  14:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  27:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/agent/pending-actions/route.ts
   35:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  131:13  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  133:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  141:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/agent/stats/route.ts
   11:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
   25:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  114:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  116:49  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/autonomous/actions/route.ts
  15:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  27:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  29:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  49:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/autonomous/guardrails/route.ts
   16:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   29:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   49:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   81:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   94:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   94:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   94:40  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  114:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  134:9   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  140:23  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  153:23  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  167:29  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/autonomous/settings/route.ts
   20:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   33:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   55:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   64:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   81:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   94:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  116:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  125:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  127:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  149:16  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/autonomous/trigger/route.ts
  14:8   warning  Missing return type on function                                                             @typescript-eslint/explicit-function-return-type
  25:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
  47:10  warning  Unexpected object value in conditional. The condition is always true                        @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/chat/public/route.ts
   39:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   48:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   88:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  107:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  124:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  124:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  138:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  149:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  208:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  224:24  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  234:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  260:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  282:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  323:14  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  373:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  378:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/google/categories/route.ts
  10:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  22:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/health/route.ts
    6:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   29:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   84:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   85:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  232:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  234:18  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/internal/sync-google-categories/route.ts
   18:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   29:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   30:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   34:9   warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
   65:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   74:24  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   75:26  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   89:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  107:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  108:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  115:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/locations/[id]/media/route.ts
   9:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  25:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  26:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  84:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/locations/[id]/reviews/route.ts
    8:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   17:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   18:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   84:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  135:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  148:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/locations/[id]/route.ts
  9:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/api/notifications/[id]/read/route.ts
  14:8   warning  Missing return type on function                                       @typescript-eslint/explicit-function-return-type
  39:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/notifications/route.ts
  12:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  21:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  23:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  24:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  59:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/api/places/autocomplete/route.ts
   7:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  11:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  13:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  18:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  21:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  41:28  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  50:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  72:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/api/reviews/route.ts
   10:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   15:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   16:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   82:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  105:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  117:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  170:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  172:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  176:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  192:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/semantic-search/route.ts
   54:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  145:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/api/semantic-search/stats/route.ts
  36:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/api/status/route.ts
   79:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   84:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  169:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/webhooks/dataforseo/route.ts
   90:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  183:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  200:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  217:21  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  296:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/api/webhooks/stripe/route.ts
   82:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   95:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  196:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  212:8  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  297:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  309:8  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/auth/callback/route.ts
  20:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  26:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  37:67  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  48:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/auth/supabase/route.ts
   5:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  13:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/changelog/page.tsx
  15:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/contact/page.tsx
  8:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/data/insights.ts
  275:9   warning  Unexpected console statement                                                                          no-console
  319:9   warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions
  320:11  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  321:11  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  327:9   warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions
  328:11  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  329:11  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  366:9   warning  Unexpected console statement                                                                          no-console
  388:13  warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions
  389:15  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  390:15  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  396:13  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  420:11  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  486:9   warning  Unexpected console statement                                                                          no-console

/Users/nabel/Projects/nnh-ai-studio/app/data/locations.ts
  271:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  315:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  332:30  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  595:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/data/overview.ts
  344:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  357:20  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  366:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  373:23  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  474:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  485:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  485:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  532:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  539:57  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  545:47  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/data/posts.ts
  225:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  226:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  227:19  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  243:59  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/data/settings.ts
  162:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  171:25  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  176:26  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/error.tsx
  28:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  79:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/features/page.tsx
  24:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/forgot-password/page.tsx
  14:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/global-error.tsx
   15:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   72:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  101:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/layout.tsx
   99:16  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  117:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/app/login/page.tsx
  14:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/not-found.tsx
  31:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/onboarding/onboarding-client.tsx
   110:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   178:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   180:70  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   224:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
   227:18  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
   284:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   385:34  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   654:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   671:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
   677:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
   702:9   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
   702:26  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
   706:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
   710:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   743:35  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   751:35  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   788:63  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   792:44  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   815:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   828:40  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   836:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   842:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   865:42  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   958:33  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
   996:27  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  1204:32  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  1206:30  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  1218:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/onboarding/page.tsx
   5:1   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  78:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/page.tsx
  15:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/pricing/page.tsx
  20:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/pricing/pricing-content.tsx
  192:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  207:11  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  212:10  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  224:15  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  271:23  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  273:27  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  284:25  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  301:15  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  306:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  365:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  374:50  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  376:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  387:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  393:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  449:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  469:27  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/app/privacy/page.tsx
  8:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/providers.tsx
  11:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/reset-password/page.tsx
  14:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/signup/page.tsx
  14:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/status/page.tsx
   78:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  150:16  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  171:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  196:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  197:34  warning  Promise returned in function argument where a void return was expected                                                                                              @typescript-eslint/no-misused-promises
  198:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/app/terms/page.tsx
  8:16  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/admin/activity-feed.tsx
  4:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/admin/alerts-card.tsx
  16:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  69:27  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/auto-refresh-wrapper.tsx
  13:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  39:15  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/admin/bulk-action-toolbar.tsx
   31:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   45:38  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   71:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   81:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  107:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  232:17  warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  302:17  warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/delete-user-dialog.tsx
   30:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   40:33  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   65:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  119:15  warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/embedding-management-with-selector.tsx
  15:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/admin/embedding-management.tsx
   55:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  103:73  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  117:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  120:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  130:33  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  136:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  139:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  151:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  155:68  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  159:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  165:46  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  197:19  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  314:31  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  346:31  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  384:31  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/export-dialog.tsx
   49:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   57:65  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   65:46  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   73:55  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   84:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  112:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  130:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  148:10  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  245:21  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/health-history-chart.tsx
  10:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/admin/health-log-table.tsx
  19:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  54:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  60:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/pagination-controls.tsx
  14:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  23:41  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/admin/quick-stats-card.tsx
  15:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  57:1  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  81:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/reactivate-user-dialog.tsx
  27:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  35:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  45:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  70:15  warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/refresh-button.tsx
   8:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  12:34  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  20:15  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/revenue-line-chart.tsx
  40:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  45:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  82:19  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  91:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/revenue-pie-chart.tsx
  19:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  20:8   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  61:11  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  66:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  67:27  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/search-input.tsx
  12:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  17:40  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  35:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/subscription-actions.tsx
   37:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   56:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   90:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  105:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  127:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  134:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  229:31  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  294:25  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/suspend-user-dialog.tsx
   29:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   38:34  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   59:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  113:21  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/admin/system-status-card.tsx
  12:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  38:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  67:10  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/top-customers-table.tsx
  27:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  36:43  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  45:35  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  53:39  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  83:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/user-activity-timeline.tsx
   55:8   warning  Missing return type on function                                                             @typescript-eslint/explicit-function-return-type
  101:17  warning  Unexpected object value in conditional. The condition is always true                        @typescript-eslint/strict-boolean-expressions
  130:22  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/admin/users-table.tsx
   54:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   62:46  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   70:63  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   84:9   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   85:9   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   89:71  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  178:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/agent/chat-loading.tsx
  10:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/agent/empty-chat-state.tsx
   93:37  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  115:37  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  235:10  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  238:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  249:27  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  255:49  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/agent/markdown-renderer.tsx
   17:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   60:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   83:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  103:15  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  107:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  107:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/agent/pending-approvals-banner.tsx
  34:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  47:47  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  58:46  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/agent/tool-message-renderer.tsx
  221:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  261:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  261:24  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  287:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  288:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  326:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  360:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  364:26  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  376:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  433:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  435:16  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  459:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  473:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/agent/tool-ui/action-list-card.tsx
  30:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  36:47  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  47:46  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/agent/tool-ui/business-stats-card.tsx
  57:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/agent/tool-ui/location-health-card.tsx
  63:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/agent/tool-ui/post-preview-card.tsx
   39:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   56:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   84:25  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   85:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  201:27  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  241:27  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/agent/tool-ui/reply-approval-card.tsx
   39:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   56:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   91:25  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   93:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  100:25  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  105:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  218:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/auth/auth-components.tsx
   22:8   warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
   56:8   warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
   57:44  warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
  121:8   warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
  174:8   warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
  187:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/auth/auth-layout.tsx
   12:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   33:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   78:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  231:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/auth/forgot-password-form.tsx
   18:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   28:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   55:57  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  102:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  138:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  149:22  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  186:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/auth/login-form.tsx
   37:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   44:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   66:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  145:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  188:48  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  192:38  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  223:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  235:17  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  260:22  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  360:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  402:49  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  413:39  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  444:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  456:17  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  481:22  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  651:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/auth/reset-password-form.tsx
   25:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   45:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   56:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   64:34  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  108:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  139:56  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  163:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  190:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  231:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  242:22  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  324:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  344:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  376:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/auth/signup-form.tsx
  8:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/billing/ai-upgrade-prompt.tsx
  29:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  41:28  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/changelog/changelog-layout.tsx
  12:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/changelog/timeline-item.tsx
  12:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  23:8   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  67:12  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  87:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/chat-bubble.tsx
  8:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/chat-header.tsx
  8:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/chat-input.tsx
  16:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  37:45  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  45:50  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/chat-messages.tsx
  15:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  52:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/chat-widget.tsx
  20:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/chat-window.tsx
  13:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  37:60  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises
  59:16  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/contact-options.tsx
  12:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/handoff-prompt.tsx
   17:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   32:51  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   51:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   93:28  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  144:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/quick-actions.tsx
  51:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/typing-indicator.tsx
  10:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/chat-widget/widget-provider.tsx
  30:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  46:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/layout/app-sidebar.tsx
   66:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  231:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  239:35  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  344:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/layout/beta-banner.tsx
  10:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  27:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/layout/header.tsx
   41:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   67:38  warning  Promise returned in function argument where a void return was expected                                                                                              @typescript-eslint/no-misused-promises
  106:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  189:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  203:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  244:31  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  251:26  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  258:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  322:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  356:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  363:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  372:46  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  380:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  383:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  508:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  531:25  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/layout/location-sync-button.tsx
  26:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  30:31  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  39:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  40:34  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  43:21  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  53:30  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  68:21  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  85:44  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/locations/ai-insights-banner.tsx
  26:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  45:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  55:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  65:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  72:49  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  83:59  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/locations/brand-dna-editor.tsx
  434:20  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/locations/category-search.tsx
   39:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   71:25  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
   87:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  104:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/locations/command-center-card.tsx
   42:8   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  132:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  132:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  152:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  173:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  190:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  197:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  208:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  231:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  258:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  262:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  271:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  274:21  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  303:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  319:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  348:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  387:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/locations/empty-state.tsx
  35:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/locations/locations-container.tsx
   45:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   60:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  107:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  136:43  warning  Promise returned in function argument where a void return was expected                                                                                              @typescript-eslint/no-misused-promises
  139:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  142:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  152:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  172:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  179:9   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  186:17  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  222:11  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  223:23  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  226:21  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  247:7   warning  Unexpected nullable boolean value in array predicate return type. Please handle the nullish case explicitly                                                         @typescript-eslint/strict-boolean-expressions
  249:9   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  274:5   warning  Unexpected nullable boolean value in array predicate return type. Please handle the nullish case explicitly                                                         @typescript-eslint/strict-boolean-expressions
  274:33  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  308:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  397:24  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  403:38  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/locations/locations-map.tsx
   35:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  108:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  126:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  132:24  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  163:9   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  174:13  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  186:24  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  187:25  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  196:47  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  214:23  warning  Promise returned in function argument where a void return was expected                                @typescript-eslint/no-misused-promises
  241:14  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  251:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  275:5   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  279:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  292:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  293:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  302:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  332:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/locations/locations-skeleton.tsx
  1:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/locations/media-uploader.tsx
   42:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   65:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   81:24  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   98:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   99:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  115:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  120:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  143:27  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  152:10  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  165:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  165:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  185:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  243:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  262:23  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  263:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/locations/pagination.tsx
  29:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/locations/profile-audit.tsx
   33:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   42:34  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   49:30  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   56:27  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  191:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  200:23  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  207:30  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  241:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  279:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  288:22  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  304:31  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  315:36  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  316:9   warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  316:37  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  362:10  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  362:38  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  402:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  402:10  warning  'ProfileAccordion' is defined but never used. Allowed unused vars must match /^_/u                 @typescript-eslint/no-unused-vars
  418:38  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  486:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  486:10  warning  'AccordionSectionHeader' is defined but never used. Allowed unused vars must match /^_/u           @typescript-eslint/no-unused-vars
  496:28  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  503:26  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  508:29  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  513:33  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  552:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  588:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  588:10  warning  'AccordionSectionContent' is defined but never used. Allowed unused vars must match /^_/u          @typescript-eslint/no-unused-vars

/Users/nabel/Projects/nnh-ai-studio/components/locations/shared/index.tsx
   21:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   37:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   66:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  107:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  141:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  145:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/locations/social-profiles-editor.tsx
   74:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   87:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  100:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  143:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  160:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  162:41  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  179:46  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  200:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  210:5   warning  Unexpected nullable string value in array predicate return type. Please handle the nullish/empty cases explicitly                                                   @typescript-eslint/strict-boolean-expressions
  215:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  218:48  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  219:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  225:43  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  244:45  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  250:27  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  342:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  389:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  476:59  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/locations/sync-progress-bar.tsx
   21:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   36:35  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   47:39  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
   58:36  warning  Promise returned in function argument where a void return was expected                                                                                              @typescript-eslint/no-misused-promises
   59:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
   61:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   99:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  112:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  125:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  133:15  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  149:23  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  156:21  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  170:21  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  180:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  193:14  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly                                                                         @typescript-eslint/strict-boolean-expressions
  193:27  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/locations/sync-prompt-banner.tsx
   23:8   warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   34:39  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
   49:28  warning  Missing return type on function                                                    @typescript-eslint/explicit-function-return-type
  100:27  warning  Promise-returning function provided to attribute where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/marketing/cta-section.tsx
  8:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/faq.tsx
  12:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/feature-grid.tsx
  33:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/hero-section.tsx
  41:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  46:37  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/how-it-works.tsx
  23:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/logo-ticker.tsx
  18:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/pricing.tsx
   74:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  102:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  150:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/marketing/site-footer.tsx
  9:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/site-header.tsx
  13:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  30:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  41:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  45:29  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  49:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  54:29  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  60:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  70:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/stats-section.tsx
  23:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/marketing/testimonials.tsx
  23:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/reviews/ai-reply-dialog.tsx
   39:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   48:46  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   55:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   69:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
   92:47  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   95:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  101:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  111:33  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  123:31  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  126:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  155:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  185:29  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  236:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  243:27  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  296:21  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/reviews/get-review-link-dialog.tsx
   90:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  107:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  111:31  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  112:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  124:64  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  125:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  218:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  309:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  561:29  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises
  622:25  warning  Promise-returning function provided to attribute where a void return was expected                  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/reviews/rating-recovery-hero.tsx
  23:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  46:24  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/reviews/recovery-actions.tsx
  56:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/reviews/review-card-new.tsx
   65:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   91:30  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  183:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  187:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  204:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  357:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  369:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  379:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/reviews/review-insights-sidebar.tsx
   27:8   warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
   39:39  warning  Missing return type on function                                                              @typescript-eslint/explicit-function-return-type
   87:8   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions
  139:8   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/reviews/selected-reviews-bar.tsx
  16:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/reviews/view-plan-dialog.tsx
   92:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  130:7   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  158:39  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  174:9   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  183:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  323:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/semantic-search/semantic-search-with-selector.tsx
  15:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/semantic-search/semantic-search.tsx
   59:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   94:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  112:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  143:27  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  165:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  168:40  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  179:55  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  188:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  196:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  219:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                                                                @typescript-eslint/strict-boolean-expressions
  284:29  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  319:29  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  365:28  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  370:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/sentry-toolbar.tsx
  22:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  28:32  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  35:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  50:24  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  64:15  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/settings/google-connection-card.tsx
   37:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   60:1   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
   98:8   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  153:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  157:34  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  162:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  175:37  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  180:36  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  185:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  198:42  warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  285:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  298:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises
  312:23  warning  Promise-returning function provided to attribute where a void return was expected                                                                                   @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/components/shared/profile-score.tsx
  2:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/shared/upgrade-modal.tsx
   74:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   86:26  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   91:28  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  146:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  154:10  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/theme-provider.tsx
  8:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/alert-dialog.tsx
    9:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   15:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   23:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   31:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   47:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   66:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   79:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   95:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  108:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  121:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  133:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/avatar.tsx
   8:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  24:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  38:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/badge.tsx
  28:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/button.tsx
  70:19  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  76:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/ui/card.tsx
   5:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  18:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  31:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  41:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  52:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  62:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/collapsible.tsx
   5:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  11:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  22:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/dialog.tsx
   19:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   25:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   31:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   38:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   54:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   67:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   77:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  159:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  172:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/dropdown-menu.tsx
  43:7  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions
  63:7  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/ui/dropzone.tsx
   32:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   50:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   87:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   98:15  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  100:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  139:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  179:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  197:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  205:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/ui/infinite-list.tsx
  31:8   warning  Missing return type on function                                    @typescript-eslint/explicit-function-return-type
  63:15  warning  Missing return type on function                                    @typescript-eslint/explicit-function-return-type
  80:12  warning  Unexpected value in conditional. A boolean expression is required  @typescript-eslint/strict-boolean-expressions
  90:35  warning  Unexpected value in conditional. A boolean expression is required  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/ui/language-switcher.tsx
   33:1   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   45:50  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  124:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  131:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  138:27  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/location-selector-wrapper.tsx
  25:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/progress.tsx
  31:49  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/components/ui/select.tsx
    9:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   16:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   97:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  118:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  136:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/sheet.tsx
  84:42  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/skeleton.tsx
  3:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/slider.tsx
  8:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/star-rating.tsx
  17:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/components/ui/table.tsx
   7:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  22:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  32:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  43:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  56:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  69:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/config/changelog.ts
  943:29  warning  Unexpected nullable boolean value in array predicate return type. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/hooks/use-ai-access.ts
  19:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/hooks/use-ai-post-generator.ts
   70:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  101:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/hooks/use-debounce.ts
  11:15  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/hooks/use-post-templates.ts
   91:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  128:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  129:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  130:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  134:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  173:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                                                                   @typescript-eslint/strict-boolean-expressions
  200:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/hooks/use-server-action.ts
  200:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  211:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  221:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/hooks/use-supabase-upload.ts
   52:63  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  130:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  138:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/hooks/use-throttled-action.ts
   91:15  warning  Missing return type on function                                         @typescript-eslint/explicit-function-return-type
  118:45  warning  Promise returned in function argument where a void return was expected  @typescript-eslint/no-misused-promises

/Users/nabel/Projects/nnh-ai-studio/hooks/use-toast.ts
   27:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   58:44  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   93:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  131:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  140:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  143:40  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  148:22  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  169:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  174:15  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  185:5   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/hooks/use-user-plan.ts
  39:5   warning  Missing return type on function                                                                                                                                     @typescript-eslint/explicit-function-return-type
  65:30  warning  Unexpected object value in conditional. The condition is always true                                                                                                @typescript-eslint/strict-boolean-expressions
  74:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                                                                          @typescript-eslint/strict-boolean-expressions
  95:5   warning  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises

/Users/nabel/Projects/nnh-ai-studio/hooks/use-widget-chat.ts
   73:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   86:5   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  235:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  287:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/i18n/request.ts
  17:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  23:9  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/instrumentation.ts
  3:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  7:9  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/admin-logger.ts
  47:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  54:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  56:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  57:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/adapter.ts
  113:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  113:28  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  123:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/autonomous/action-executor.ts
   46:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   74:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   78:9   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   85:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  135:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  175:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/autonomous/anomaly-detector.ts
  125:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  128:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/autonomous/index.ts
  145:9   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  191:38  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  212:43  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  270:5   warning  Unexpected console statement                                                                          no-console
  345:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  346:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  359:7   warning  Unexpected console statement                                                                          no-console
  431:13  warning  Unexpected console statement                                                                          no-console
  548:7   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  588:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/autonomous/monitors/rating-monitor.ts
  51:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/autonomous/monitors/review-monitor.ts
   64:15   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  153:27   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  160:111  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/competitive/google-places.ts
   46:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   47:5   warning  Unexpected console statement                                                                       no-console
   68:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   91:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   92:5   warning  Unexpected console statement                                                                       no-console
  116:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  138:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  139:5   warning  Unexpected console statement                                                                       no-console
  166:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  179:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  180:20  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  182:23  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  183:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  203:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/competitive/index.ts
   140:8   warning  Unexpected object value in conditional. The condition is always true                                                  @typescript-eslint/strict-boolean-expressions
   184:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                     @typescript-eslint/strict-boolean-expressions
   371:8   warning  Unexpected object value in conditional. The condition is always true                                                  @typescript-eslint/strict-boolean-expressions
   408:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                     @typescript-eslint/strict-boolean-expressions
   452:27  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                            @typescript-eslint/strict-boolean-expressions
   461:23  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                            @typescript-eslint/strict-boolean-expressions
   544:8   warning  Unexpected object value in conditional. The condition is always true                                                  @typescript-eslint/strict-boolean-expressions
   560:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                     @typescript-eslint/strict-boolean-expressions
   736:51  warning  Unexpected nullable boolean value in array predicate return type. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
   740:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                     @typescript-eslint/strict-boolean-expressions
   747:13  warning  Unexpected nullable number value in array predicate return type. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   764:46  warning  Unexpected nullable boolean value in array predicate return type. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
   768:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                     @typescript-eslint/strict-boolean-expressions
   770:9   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                  @typescript-eslint/strict-boolean-expressions
   832:8   warning  Unexpected object value in conditional. The condition is always true                                                  @typescript-eslint/strict-boolean-expressions
   859:23  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                  @typescript-eslint/strict-boolean-expressions
   910:15  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                  @typescript-eslint/strict-boolean-expressions
   911:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                  @typescript-eslint/strict-boolean-expressions
  1046:23  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                  @typescript-eslint/strict-boolean-expressions
  1049:14  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/embeddings.ts
    7:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   18:5   warning  Unexpected console statement                                                                       no-console
   29:7   warning  Unexpected console statement                                                                       no-console
   34:7   warning  Unexpected console statement                                                                       no-console
   60:7   warning  Unexpected console statement                                                                       no-console
  223:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  293:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  356:5   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/lib/ai/generate-reply.ts
   63:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   63:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  139:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  142:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  148:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  151:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  156:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  159:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  164:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  170:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  202:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  223:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  230:5   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  259:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  259:19  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  266:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/memory/index.ts
   75:10  warning  Unexpected object value in conditional. The condition is always true                                         @typescript-eslint/strict-boolean-expressions
  239:13  warning  Unexpected nullable boolean value in array predicate return type. Please handle the nullish case explicitly  @typescript-eslint/strict-boolean-expressions
  249:9   warning  Unexpected console statement                                                                                 no-console
  417:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly            @typescript-eslint/strict-boolean-expressions
  618:46  warning  Unexpected any value in array predicate return type. An explicit comparison or type conversion is required   @typescript-eslint/strict-boolean-expressions
  620:12  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions
  648:21  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions
  649:27  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions
  665:16  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions
  710:43  warning  Unexpected any value in array predicate return type. An explicit comparison or type conversion is required   @typescript-eslint/strict-boolean-expressions
  719:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions
  719:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions
  722:29  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required                   @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/memory/memory-injector.ts
  116:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  205:7   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  245:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  267:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  267:25  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  287:19  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/predictions/index.ts
   85:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  686:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/prompts/context-builder.ts
   89:38   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   89:108  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   93:7    warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   93:29   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   95:17   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   95:78   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  107:46   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  125:9    warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  125:29   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  127:32   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  127:88   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  131:9    warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  131:29   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  133:23   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  133:83   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  161:69   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  174:9    warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/prompts/index.ts
  151:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  156:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/prompts/post-generator.ts
   99:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  122:81  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  128:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  135:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  186:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/prompts/widget-mode.ts
  169:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  170:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  171:16  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/review-analysis/index.ts
  300:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  343:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/review-analysis/pattern-detector.ts
  119:7   warning  Unexpected console statement                                                                       no-console
  201:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  250:7   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  252:32  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  253:29  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  259:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  273:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  291:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  374:20  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  408:24  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/semantic-router.ts
   426:5   warning  Unexpected console statement                                                                       no-console
   459:3   warning  Unexpected console statement                                                                       no-console
   550:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   551:5   warning  Unexpected console statement                                                                       no-console
   582:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   586:7   warning  Unexpected console statement                                                                       no-console
   612:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   916:6   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  1034:55  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  1041:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/tools/analytics.ts
  178:21  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  179:20  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  229:17  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  229:37  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  299:14  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  359:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  389:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  419:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  447:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  452:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/tools/memory.ts
  34:41  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  67:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/tools/posts.ts
  53:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/tools/profile.ts
  293:13  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  295:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  299:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  303:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  305:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  307:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  309:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  311:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  351:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  362:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  551:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  622:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  651:14  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  658:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  664:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  669:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  674:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  679:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  684:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  689:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  691:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  728:14  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/tools/reviews.ts
  125:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  127:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  132:13  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  189:12  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  198:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  207:26  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  249:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  308:28  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  318:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  386:45  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  390:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  417:45  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  447:45  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  521:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  530:22  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  565:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  591:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  594:14  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  700:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  706:45  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  711:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  735:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  738:45  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  743:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  766:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  772:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  778:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  804:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/ai/track-usage.ts
   25:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   49:5   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   59:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  146:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  177:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/cache.ts
    9:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
    9:41  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   51:5   warning  Unexpected console statement                                                                       no-console
   72:5   warning  Unexpected console statement                                                                       no-console
   86:5   warning  Unexpected console statement                                                                       no-console
  105:5   warning  Unexpected console statement                                                                       no-console
  169:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  174:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  180:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  196:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  214:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  224:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  236:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  246:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  257:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  263:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  269:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  275:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/config/owner.ts
  15:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/config/subscription-plans.ts
  127:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  157:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  186:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/db/admin-helpers.ts
  13:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  37:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  65:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  76:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  87:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/db/index.ts
   9:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  12:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  29:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  41:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/db/schema.ts
  37:10  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/email/send-email.ts
   4:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  18:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  25:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  26:5   warning  Unexpected console statement                                                                       no-console
  44:5   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/lib/email/templates/critical-alert.ts
  41:9   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  56:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/email/templates/daily-summary.ts
  109:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/export/pdf-exporter.ts
  44:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/format-time-ago.ts
  11:8  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/google/auth.ts
  15:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  20:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  20:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  20:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  51:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  67:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/google/performance-service.ts
   62:10  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   67:11  warning  Unexpected console statement                                                                       no-console
  105:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  122:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  201:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  208:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  334:29  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  635:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  651:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  748:7   warning  Unexpected console statement                                                                       no-console
  754:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  771:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  786:7   warning  Unexpected console statement                                                                       no-console
  793:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/google/posts.ts
  144:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  153:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  175:7   warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  178:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  204:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  346:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  349:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  352:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  362:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  363:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  364:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/google/types/performance.ts
  316:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/i18n/locale.ts
  55:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/ai-processor.ts
   22:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  132:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  160:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  167:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  251:19  warning  Unexpected value in conditional. A boolean expression is required                                  @typescript-eslint/strict-boolean-expressions
  251:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  260:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  356:13  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  363:15  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/autonomous-agent.ts
   99:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  126:36  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  215:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  226:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  236:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  237:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  238:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  278:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  366:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  413:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  429:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  430:25  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  435:26  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  460:36  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  463:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  470:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/batch-reply.ts
   54:12  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   96:11  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  120:37  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  124:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/cleanup-old-logs.ts
  19:5  warning  Unexpected console statement  no-console
  61:5  warning  Unexpected console statement  no-console

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/competitive.ts
  92:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/detect-events.ts
  23:10  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/embedding-processor.ts
  403:55  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  406:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  431:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/generate-daily-brief.ts
   80:10   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   86:25   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   87:25   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   96:1    warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  151:16   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  155:101  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  159:12   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  160:13   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  166:15   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  201:10   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  264:95   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  269:12   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  289:5    warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  311:24   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  316:21   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  318:7    warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  319:32   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  346:5    warning  Unexpected console statement                                                                       no-console
  353:5    warning  Unexpected console statement                                                                       no-console
  431:5    warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/generate-reports.ts
  44:15  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/memory-processor.ts
   39:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  112:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/monitor-system-health.ts
   18:5   warning  Unexpected console statement                                                                       no-console
   80:46  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  157:9   warning  Unexpected console statement                                                                       no-console
  161:5   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/notifications.ts
  145:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  168:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/overview-automation.ts
   45:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   46:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   56:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   57:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   58:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
   59:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   66:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  133:5   warning  Unexpected console statement                                                                          no-console
  146:9   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  169:10  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  187:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  193:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  211:5   warning  Unexpected console statement                                                                          no-console
  261:5   warning  Unexpected console statement                                                                          no-console
  293:85  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  305:5   warning  Unexpected console statement                                                                          no-console
  340:5   warning  Unexpected console statement                                                                          no-console
  367:5   warning  Unexpected console statement                                                                          no-console
  418:5   warning  Unexpected console statement                                                                          no-console
  440:9   warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  453:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  454:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  455:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  456:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  462:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  479:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  502:5   warning  Unexpected console statement                                                                          no-console
  531:5   warning  Unexpected console statement                                                                          no-console
  589:5   warning  Unexpected console statement                                                                          no-console
  616:5   warning  Unexpected console statement                                                                          no-console
  718:7   warning  Unexpected console statement                                                                          no-console
  729:7   warning  Unexpected console statement                                                                          no-console
  741:5   warning  Unexpected console statement                                                                          no-console

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/post-publisher.ts
   81:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   94:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  140:7   warning  Unexpected console statement                                                                          no-console
  171:50  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  172:13  warning  Unexpected console statement                                                                          no-console
  185:18  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  206:15  warning  Unexpected console statement                                                                          no-console
  271:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  390:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/review-analyzer.ts
   54:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
   59:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   97:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  181:18  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  217:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/send-critical-alert.ts
  30:5  warning  Unexpected console statement  no-console

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/send-daily-summary.ts
   45:50  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  108:5   warning  Unexpected console statement                                                                          no-console

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-location-dna.ts
   90:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   95:40  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  117:8   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  123:26  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  153:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  154:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  162:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  166:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  170:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  186:11  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  186:26  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-location-kb.ts
   54:31  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
   65:9   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  102:35  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  104:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  111:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  114:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  117:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  199:15  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions
  200:30  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly        @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-locations.ts
   31:1   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  291:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  386:69  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  402:85  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  407:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  427:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  427:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  430:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  494:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  494:32  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  515:38  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  532:40  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  536:39  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  559:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  559:37  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  560:27  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  560:39  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  642:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  677:17  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  689:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-media.ts
   30:1   warning  Missing return type on function                                                                                    @typescript-eslint/explicit-function-return-type
  162:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  169:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  207:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  214:15  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  224:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  243:19  warning  Unexpected value in conditional. A boolean expression is required                                                  @typescript-eslint/strict-boolean-expressions
  244:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  245:20  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  250:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  250:42  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  252:26  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  270:19  warning  Unexpected nullable string value in array predicate return type. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  293:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  310:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  318:35  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  327:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  335:36  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  354:9   warning  Unexpected value in conditional. A boolean expression is required                                                  @typescript-eslint/strict-boolean-expressions
  354:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  393:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  393:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  398:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions
  401:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly                  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-orchestrator.ts
  15:1  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-posts.ts
   25:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  111:30  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  124:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  153:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  234:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  234:37  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  235:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  261:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  270:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  271:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  272:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  281:22  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/functions/sync-reviews.ts
   24:1   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  230:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  289:38  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  304:34  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  514:13  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  520:16  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/inngest/utils/auth.ts
   23:10  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   39:25  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   46:5   warning  Unexpected console statement                                                                          no-console
   87:5   warning  Unexpected console statement                                                                          no-console
  110:7   warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/logger.ts
   73:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   74:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   84:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   86:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  102:7   warning  Unexpected console statement                                                                       no-console
  111:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  112:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  113:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  114:3   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/logger/newrelic.ts
   26:7   warning  Unexpected console statement                                                                no-console
   36:7   warning  Unexpected console statement                                                                no-console
   38:7   warning  Unexpected console statement                                                                no-console
   48:7   warning  Unexpected console statement                                                                no-console
   50:7   warning  Unexpected console statement                                                                no-console
   61:9   warning  Unexpected console statement                                                                no-console
   70:9   warning  Unexpected console statement                                                                no-console
   73:18  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required  @typescript-eslint/strict-boolean-expressions
   79:7   warning  Unexpected console statement                                                                no-console
   89:7   warning  Unexpected console statement                                                                no-console
   99:7   warning  Unexpected console statement                                                                no-console
  117:7   warning  Unexpected console statement                                                                no-console
  127:7   warning  Unexpected console statement                                                                no-console

/Users/nabel/Projects/nnh-ai-studio/lib/notifications/channels/email.ts
   15:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   25:3   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   27:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  117:17  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  162:5   warning  Unexpected console statement                                                                       no-console
  168:24  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  254:5   warning  Unexpected console statement                                                                       no-console
  275:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/notifications/index.ts
   70:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   82:7  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  207:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  326:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  382:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  423:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/profile/score-calculator.ts
   99:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  129:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  144:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  176:22  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  177:7   warning  Unexpected value in conditional. A boolean expression is required                                     @typescript-eslint/strict-boolean-expressions
  192:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  192:28  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  197:7   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required            @typescript-eslint/strict-boolean-expressions
  228:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  291:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  306:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  342:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/rate-limit.ts
   13:3  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  178:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  182:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/safe-action.ts
  102:5   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  108:14  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  111:5   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  122:14  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  289:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  292:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  295:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  326:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  329:11  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  342:7   warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  404:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/seo/geo-grid-service.ts
  205:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  205:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  319:33  warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  526:28  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  527:28  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
  720:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  738:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type
  757:8   warning  Missing return type on function                                                                       @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/services/ai-learning-service.ts
  172:7   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  315:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  322:12  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
  336:18  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  352:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  353:3   warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/lib/services/competitor-service.ts
   31:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   57:21  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   61:10  warning  Unexpected any value in conditional. An explicit comparison or type conversion is required         @typescript-eslint/strict-boolean-expressions
   71:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  127:8   warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  179:8   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  185:8   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  185:25  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/services/daily-brief-service.ts
   39:20  warning  Unexpected nullable number value in conditional. Please handle the nullish/zero/NaN cases explicitly  @typescript-eslint/strict-boolean-expressions
   40:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   50:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   51:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   52:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
   53:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
   60:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  111:17  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  112:21  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  113:17  warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  114:19  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions
  120:6   warning  Unexpected nullable boolean value in conditional. Please handle the nullish case explicitly           @typescript-eslint/strict-boolean-expressions
  177:10  warning  Unexpected object value in conditional. The condition is always true                                  @typescript-eslint/strict-boolean-expressions
  272:9   warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly     @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/services/event-correlation-service.ts
  69:14  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  69:51  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/services/notification-service.ts
   66:9   warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  137:10  warning  Unexpected object value in conditional. The condition is always true                               @typescript-eslint/strict-boolean-expressions
  146:23  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/services/report-service.ts
   96:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  149:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/stripe.ts
  3:6  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/supabase/client.ts
  3:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/supabase/media-storage.ts
  249:29  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/supabase/middleware.ts
  4:8  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/supabase/server.ts
   6:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  47:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  50:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  58:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/lib/utils.ts
    5:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
   17:8  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
   47:7  warning  Unexpected console statement                                                                       no-console
   54:5  warning  Unexpected console statement                                                                       no-console
   66:7  warning  Unexpected console statement                                                                       no-console
  108:8  warning  Missing return type on function                                                                    @typescript-eslint/explicit-function-return-type
  131:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  136:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  146:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  151:7  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  158:5  warning  Unexpected console statement                                                                       no-console
  197:7  warning  Unexpected console statement                                                                       no-console

/Users/nabel/Projects/nnh-ai-studio/lib/utils/video-frames.ts
   31:39  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   59:24  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
   70:39  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  118:25  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  157:24  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/validations/media.ts
  230:33  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  239:24  warning  Missing return type on function  @typescript-eslint/explicit-function-return-type
  268:8   warning  Missing return type on function  @typescript-eslint/explicit-function-return-type

/Users/nabel/Projects/nnh-ai-studio/lib/validations/post.ts
  101:64  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  111:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  118:12  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  128:47  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions
  137:33  warning  Unexpected nullable string value in conditional. Please handle the nullish/empty cases explicitly  @typescript-eslint/strict-boolean-expressions

/Users/nabel/Projects/nnh-ai-studio/middleware.ts
  4:8  warning  Missing return type on function                                       @typescript-eslint/explicit-function-return-type
  9:7  warning  Unexpected object value in conditional. The condition is always true  @typescript-eslint/strict-boolean-expressions

✖ 2701 problems (2 errors, 2699 warnings)

 ELIFECYCLE  Command failed with exit code 1.
➜  nnh-ai-studio git:(upgrade-2026) ✗ 
