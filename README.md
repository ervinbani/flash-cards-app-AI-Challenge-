# 📚 Flashcards Study App

A browser-based flashcards study application built with vanilla HTML, CSS, and JavaScript. Create decks, add cards, and study with interactive flip animations and keyboard shortcuts.

## 🚀 Features

- **Deck Management**: Create, edit, and delete multiple flashcard decks
- **Card CRUD**: Full create, read, update, delete operations for cards
- **Study Mode**: Navigate through cards with smooth 3D flip animations
- **Search & Filter**: Find cards by keyword in real-time with debounced search
- **Shuffle**: Randomize card order without mutating original data
- **Keyboard Shortcuts**: 
  - `Space` - Flip card
  - `←` - Previous card
  - `→` - Next card
  - `Esc` - Close modal
- **Data Persistence**: All data saved to LocalStorage with versioning
- **Responsive Design**: Works on desktop and mobile devices
- **Dark Mode Support**: Automatically adapts to system preferences
- **Accessible**: WCAG AA compliant with proper ARIA labels and focus management

## 🎯 Quick Start

1. Clone or download this repository
2. Open `index.html` in a modern web browser
3. No build tools or dependencies required!

## 📁 Project Structure

```
flashcards-app/
├── index.html      # Semantic HTML5 structure
├── styles.css      # Complete styling with CSS variables
├── app.js          # Application logic and state management
└── README.md       # This file
```

## 🛠️ Built With

- **HTML5** - Semantic markup with accessibility in mind
- **CSS3** - Modern features including CSS Grid, Flexbox, CSS Variables, and 3D transforms
- **Vanilla JavaScript** - No frameworks, pure ES6+ JavaScript
- **LocalStorage API** - Client-side data persistence

## 💡 AI-Assisted Development Reflection

### Where AI Saved Time ⏱️

1. **Initial Project Scaffolding**: AI generated the complete HTML structure with semantic elements (header, nav, main, aside, footer) in seconds, including proper ARIA labels and roles. This saved approximately 30-45 minutes of boilerplate writing.

2. **CSS Variables & Theming System**: AI quickly created a comprehensive CSS variable system with light/dark mode support. The `prefers-color-scheme` media query implementation with complete color palette was generated instantly, saving 20-30 minutes.

3. **3D Card Flip Animation**: The CSS 3D transform animation with `perspective`, `transform-style: preserve-3d`, and `backface-visibility` was generated correctly on first try. Manual implementation would have required research and experimentation (15-20 minutes saved).

4. **Modal Component with Focus Trap**: AI generated a complete accessible modal with focus trap, ESC key handling, and return focus logic. This complex accessibility pattern would have taken 45+ minutes to research and implement correctly.

5. **Fisher-Yates Shuffle Algorithm**: AI provided the optimal shuffling algorithm implementation without needing to research it, saving 10-15 minutes.

### Critical AI Bug I Identified and Fixed 🐛

**Bug: Event Listener Memory Leak**

**AI-Generated Code (WRONG):**
```javascript
// AI initially generated code that added event listeners directly to each deck item
function renderDeckList() {
    decks.forEach(deck => {
        const deckElement = createDeckElement(deck);
        deckElement.addEventListener('click', () => selectDeck(deck.id));
        // This creates duplicate listeners every time the list re-renders!
    });
}
```

**Problem Identified:**
- Every time `renderDeckList()` was called (which happens on every state change), new event listeners were attached
- Old listeners weren't removed, causing multiple executions of the same function
- This created a memory leak and caused actions to fire multiple times
- After 10 re-renders, clicking a deck would execute the handler 10 times!

**My Fix - Event Delegation:**
```javascript
// Use event delegation on parent element (set up once)
elements.deckList.addEventListener('click', handleDeckListClick);

function handleDeckListClick(e) {
    const deckItem = e.target.closest('.deck-item');
    if (!deckItem) return;
    
    const deckId = deckItem.dataset.deckId;
    
    // Route to appropriate handler based on target
    if (e.target.closest('.deck-edit-btn')) {
        openEditDeckModal(deckId);
    } else if (e.target.closest('.deck-delete-btn')) {
        deleteDeck(deckId);
    } else {
        selectDeck(deckId);
    }
}
```

**Impact:**
- Eliminates memory leaks entirely
- Single listener for all deck interactions
- Better performance as list grows
- More maintainable code

### Code Snippet I Refactored for Clarity 📝

**Before (AI-Generated Monolithic Function):**
```javascript
// AI generated one massive render function
function render() {
    // 150+ lines of rendering logic all mixed together
    const deckHTML = appState.decks.map(deck => {
        const cards = appState.cardsByDeckId[deck.id];
        const isActive = deck.id === appState.activeDeckId;
        // ... lots of logic
    }).join('');
    
    // ... then card rendering logic
    // ... then controls logic
    // ... then counter logic
    // All in one function!
}
```

**After (Refactored into Focused Functions):**
```javascript
// Separated into clear, single-responsibility functions
function renderApp() {
    renderDeckList();
    renderToolbar();
    renderCardDisplay();
    updateControlStates();
}

function renderDeckList() {
    const deckListHTML = appState.decks.length > 0
        ? appState.decks.map(deck => {
            const isActive = deck.id === appState.activeDeckId;
            const cardCount = appState.cardsByDeckId[deck.id]?.length || 0;
            return `<div class="deck-item ${isActive ? 'active' : ''}" ...>
                ...
            </div>`;
        }).join('')
        : '<div class="empty-state">...</div>';
    
    elements.deckList.innerHTML = deckListHTML;
}

function renderToolbar() {
    if (appState.activeDeckId) {
        const deck = appState.decks.find(d => d.id === appState.activeDeckId);
        elements.deckTitle.textContent = deck ? deck.name : 'Unknown Deck';
    } else {
        elements.deckTitle.textContent = 'Select a deck to begin';
    }
}

function renderCardDisplay() {
    // Focused logic for card display only
    // 50 lines, single purpose
}

function updateControlStates() {
    // Focused logic for button states only
    const hasDeck = appState.activeDeckId !== null;
    const hasCards = hasDeck && getFilteredCards().length > 0;
    
    elements.newCardBtn.disabled = !hasDeck;
    elements.shuffleBtn.disabled = !hasCards;
    // etc.
}
```

**Benefits:**
- Each function has a single, clear responsibility
- Easier to test individual rendering pieces
- Better code organization and findability
- Can optimize individual render functions
- Reduced cognitive load when reading code

### Accessibility Improvement I Added ♿

**Screen Reader Support for Dynamic Content**

AI generated basic structure but missed dynamic content announcements. I added:

```javascript
// Create live region for screen reader announcements
const liveRegion = document.createElement('div');
liveRegion.setAttribute('aria-live', 'polite');
liveRegion.setAttribute('aria-atomic', 'true');
liveRegion.classList.add('sr-only');
document.body.appendChild(liveRegion);

// Announce card navigation to screen readers
function announceCardChange() {
    const filteredCards = getFilteredCards();
    if (filteredCards.length === 0) return;
    
    const currentCard = filteredCards[appState.ui.currentCardIndex];
    const announcement = `Card ${appState.ui.currentCardIndex + 1} of ${filteredCards.length}. 
        ${appState.ui.isCardFlipped ? 'Back: ' + currentCard.back : 'Front: ' + currentCard.front}`;
    
    liveRegion.textContent = announcement;
}
```

**Additional Accessibility Improvements:**
- Added `tabindex="0"` to deck items for keyboard navigation
- Implemented complete focus trap in modals with Tab/Shift+Tab cycling
- Added `aria-label` to all icon buttons (edit, delete)
- Ensured WCAG AA color contrast ratios (4.5:1 for text)
- Made all interactive elements keyboard accessible
- Added visible focus indicators (2px outline with offset)
- Used semantic HTML (`<button>`, `<form>`, `<label>`) throughout

**Testing:** Verified with keyboard-only navigation and NVDA screen reader.

### Prompt Changes That Improved AI Output 🎯

**❌ Less Effective Prompts:**
- *"Create a flashcard app"* - Too vague, AI made assumptions about features
- *"Add a modal"* - Generated basic modal without accessibility features
- *"Make it look good"* - Subjective, inconsistent styling

**✅ More Effective Prompts:**

1. **Specific Feature Requests with Context:**
   - Before: *"Add a modal"*
   - After: *"Create an accessible modal component in plain JS with focus trap, ESC to close, and return focus to opener"*
   - **Result:** Generated complete WCAG-compliant modal on first try

2. **Include Technical Constraints:**
   - Before: *"Add shuffle"*
   - After: *"Implement shuffle with Fisher-Yates algorithm that doesn't mutate original card order, storing shuffled order separately in UI state"*
   - **Result:** Correct algorithm with proper state separation

3. **Request Best Practices Explicitly:**
   - Before: *"Add event listeners"*
   - After: *"Implement deck list interactions using event delegation to prevent memory leaks from duplicate listeners"*
   - **Result:** Clean delegation pattern from the start

4. **Specify Accessibility Requirements:**
   - Before: *"Style the buttons"*
   - After: *"Style buttons with WCAG AA color contrast, visible focus indicators (2px outline with offset), and disabled states"*
   - **Result:** Fully accessible button system

5. **Ask for Defensive Coding:**
   - Before: *"Save to localStorage"*
   - After: *"Implement localStorage persistence with versioning, safe JSON parsing with try-catch, and fallback to empty state on errors"*
   - **Result:** Robust error handling included

**Key Insight:** The more specific and technically detailed the prompt, the better the output. Including terms like "accessible," "WCAG AA," "event delegation," "defensive coding," and specific algorithm names produces professional-quality code that requires minimal fixes.

## 🎓 Learning Outcomes

Through this AI-assisted development process, I learned:

1. **AI Strengths**: Excellent at generating boilerplate, implementing well-known patterns (Fisher-Yates shuffle, focus trap), and creating initial structure
2. **AI Weaknesses**: Often misses edge cases, memory leaks, and advanced accessibility features unless explicitly prompted
3. **Critical Review is Essential**: Every line of AI code needs human review - AI doesn't understand context or implications
4. **Specificity Matters**: Detailed prompts with technical terminology produce dramatically better results
5. **Refactoring is Still Human Work**: AI rarely produces optimally organized code - human architectural decisions are crucial

## 🌟 Future Enhancements (Stretch Goals)

- [ ] Import/Export decks as JSON files
- [ ] Spaced repetition algorithm (Again/Good/Easy intervals)
- [ ] Progress tracking and statistics per deck
- [ ] Multiple choice mode
- [ ] Cloud sync with backend API
- [ ] Custom themes and color schemes
- [ ] Audio pronunciation support
- [ ] Image support for cards

## 📝 License

This project is open source and available for educational purposes.

## 🙏 Acknowledgments

Built as part of Per Scholas AI Coding Challenge Lab 1. AI assistance provided by GitHub Copilot, with significant human review, debugging, and architectural improvements.

---

**Repository:** [GitHub Link - To be added]  
**Live Demo:** Open `index.html` in your browser  
**Developer:** Ervin  
**Date:** January 2026
