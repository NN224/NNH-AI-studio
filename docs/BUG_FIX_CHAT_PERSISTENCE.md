# Bug Fix: Chat Persistence on Tab Switch

## 🐛 Problem

When switching between tabs (e.g., Overview → Reviews → Posts), the chat history persisted instead of clearing. This created confusion:

- Old messages from Overview remained visible on Reviews page
- Empty state with contextual suggestions didn't appear
- User saw messages meant for different specialist

**Root Cause:** The `AgentInterface` component is mounted once in the layout and stays persistent. The `messages` state wasn't being reset when the `activeTab` prop changed.

---

## ✅ Solution

Added automatic chat reset on tab change using `useEffect` and `useRef` to track previous tab state.

### Changes Made:

**File:** `components/agent/agent-interface.tsx`

#### 1. Added Previous Tab Ref (Line ~112)

```typescript
const previousTabRef = useRef<string | undefined>(activeTab);
```

This ref stores the previous tab value to detect actual tab changes (not just re-renders).

#### 2. Added Tab Change Detection Effect (Line ~245)

```typescript
// Reset chat when switching between main tabs
useEffect(() => {
  // Only reset if:
  // 1. We're not in a persistent chat (no chatId)
  // 2. Initial messages are loaded
  // 3. The tab has actually changed (not just re-render)
  if (!chatId && initialMessagesLoaded) {
    const previousTab = previousTabRef.current;

    // Check if tab actually changed
    if (previousTab !== activeTab && previousTab !== undefined) {
      // Clear messages to show fresh empty state for new tab
      setMessages([]);

      // Clear input if user was typing
      setInput("");
    }

    // Update ref for next comparison
    previousTabRef.current = activeTab;
  }
}, [activeTab, chatId, initialMessagesLoaded, setMessages]);
```

---

## 🎯 How It Works

### Logic Flow:

```
User clicks "Reviews" tab
  ↓
activeTab prop changes from "overview" to "reviews"
  ↓
useEffect detects change:
  - previousTabRef.current = "overview"
  - activeTab = "reviews"
  - They don't match → tab changed!
  ↓
Clear messages: setMessages([])
Clear input: setInput("")
  ↓
Update ref: previousTabRef.current = "reviews"
  ↓
Empty state appears with Reviews-specific suggestions
```

### Safety Checks:

1. **`!chatId`** - Don't clear if user is in a persistent conversation
   - Allows users to have ongoing chats that persist across navigations
   - Only clears for new, tab-specific interactions

2. **`initialMessagesLoaded`** - Wait for initial load to complete
   - Prevents clearing during component mount
   - Ensures we don't interfere with chat history loading

3. **`previousTab !== activeTab`** - Verify actual change occurred
   - Prevents clearing on re-renders with same tab
   - Only triggers on genuine tab switches

4. **`previousTab !== undefined`** - Skip on first render
   - Prevents clearing on initial component mount
   - Only clears on subsequent tab changes

---

## 🧪 Testing Scenarios

### ✅ Scenario 1: Switch from Overview to Reviews

```
1. User on Overview, sees "General Manager"
2. Has ongoing conversation about daily briefing
3. Clicks "Reviews" tab
4. Messages clear ✅
5. Sees "Customer Experience Specialist" ✅
6. Empty state shows: ✍️ 🤬 ⭐ 📊 ✅
```

### ✅ Scenario 2: Switch from Reviews to Posts

```
1. User on Reviews, drafting replies
2. Clicks "Posts" tab
3. Messages clear ✅
4. Sees "Content Creator" ✅
5. Empty state shows post-related suggestions ✅
```

### ✅ Scenario 3: Navigate within Reviews (No Clear)

```
1. User on Reviews, has conversation
2. Clicks pagination (still on /reviews)
3. Messages remain ✅ (activeTab unchanged)
4. User can continue conversation
```

### ✅ Scenario 4: Persistent Chat with chatId (No Clear)

```
1. User in persistent chat (has chatId)
2. Switches tabs
3. Messages remain ✅ (chatId present)
4. Allows cross-tab conversations
```

### ✅ Scenario 5: Typing Input (Gets Cleared)

```
1. User on Overview, typing message
2. Clicks "Reviews" before sending
3. Input cleared ✅
4. Fresh start on new tab
```

---

## 🎓 Technical Considerations

### Why Use `useRef` Instead of State?

```typescript
// ❌ BAD - Would cause extra re-render
const [previousTab, setPreviousTab] = useState(activeTab);

// ✅ GOOD - No re-render, just tracks value
const previousTabRef = useRef(activeTab);
```

Using `useRef`:

- Doesn't trigger re-renders when updated
- Persists across renders
- Perfect for tracking previous values
- Efficient for comparisons

### Why Check `chatId`?

```typescript
if (!chatId && initialMessagesLoaded) {
  // Only reset for non-persistent chats
}
```

This allows two modes:

1. **Tab-specific mode** (no chatId): Fresh context per tab
2. **Persistent chat mode** (with chatId): Ongoing conversation

### Dependency Array Explained:

```typescript
}, [activeTab, chatId, initialMessagesLoaded, setMessages]);
```

- **`activeTab`**: Triggers when user switches tabs
- **`chatId`**: Re-check if chat mode changes
- **`initialMessagesLoaded`**: Wait for initial load
- **`setMessages`**: Stable function from useChat

---

## 📊 Before vs After

### Before Fix:

```
Overview (General Manager)
User: "Give me daily briefing"
AI: "Here's your business health..."

[User clicks Reviews tab]

Reviews (Customer Experience Specialist)
User: "Give me daily briefing" ← OLD MESSAGE STILL VISIBLE
AI: "Here's your business health..." ← WRONG CONTEXT
```

### After Fix:

```
Overview (General Manager)
User: "Give me daily briefing"
AI: "Here's your business health..."

[User clicks Reviews tab]

Reviews (Customer Experience Specialist)
[Empty state with contextual buttons]
✍️ Help me reply
🤬 Analyze negative feedback
⭐ Thank 5-star reviewers
📊 Sentiment Analysis
```

---

## 🚀 Benefits

1. **Clean Context**: Each tab starts fresh
2. **Correct Suggestions**: Empty state shows tab-specific actions
3. **No Confusion**: No mixing of different specialist contexts
4. **Better UX**: Clear visual indication of context switch
5. **Specialist Identity**: Each tab maintains its unique personality

---

## 📝 Files Modified

**`components/agent/agent-interface.tsx`**

- Line ~112: Added `previousTabRef` for tracking
- Line ~245: Added tab change detection useEffect

**Total changes:** ~25 lines added

---

## ✨ Status: **FIXED**

The chat persistence bug is resolved. Chat history now:

- ✅ Clears on tab switch (Overview → Reviews)
- ✅ Shows correct empty state per tab
- ✅ Displays contextual suggestions
- ✅ Maintains specialist identity
- ✅ Preserves persistent chats (with chatId)
- ✅ Doesn't clear on sub-navigation

**Ready for production!** 🚀
