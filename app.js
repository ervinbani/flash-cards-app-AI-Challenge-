/* ===================================
   FLASHCARDS STUDY APP
   A browser-based flashcard application
   =================================== */

// ===================================
// APPLICATION STATE
// ===================================
// Central state object to manage all app data
let appState = {
    decks: [],              // Array of deck objects: { id, name, createdAt }
    cardsByDeckId: {},      // Object mapping deckId to array of cards: { id, front, back, updatedAt }
    activeDeckId: null,     // Currently selected deck ID
    ui: {
        currentCardIndex: 0,     // Index of current card in study mode
        isCardFlipped: false,    // Whether card is showing back
        searchQuery: '',         // Current search filter
        studyOrder: [],          // Array of card IDs in current study order
        isShuffled: false        // Whether current deck is shuffled
    }
};

// ===================================
// DOM ELEMENT REFERENCES
// ===================================
// Cache DOM elements for better performance
let elements = {};

// ===================================
// INITIALIZATION
// ===================================
/**
 * Initialize the app when DOM is loaded
 * This is the entry point of the application
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Flashcards App Initializing...');
    
    // Cache all DOM element references
    cacheElements();
    
    // Load saved data from LocalStorage
    loadState();
    
    // Set up all event listeners
    initializeEventListeners();
    
    // Render initial UI
    renderApp();
    
    console.log('✅ App Initialized Successfully');
});

/**
 * Cache DOM elements to avoid repeated queries
 * AI IMPROVEMENT: Using object structure for better organization
 */
function cacheElements() {
    elements = {
        // Header elements
        newDeckBtn: document.getElementById('newDeckBtn'),
        
        // Sidebar elements
        deckList: document.getElementById('deckList'),
        
        // Toolbar elements
        deckTitle: document.getElementById('deckTitle'),
        searchInput: document.getElementById('searchInput'),
        shuffleBtn: document.getElementById('shuffleBtn'),
        newCardBtn: document.getElementById('newCardBtn'),
        
        // Card display elements
        cardDisplay: document.getElementById('cardDisplay'),
        cardCounter: document.getElementById('cardCounter'),
        
        // Study control elements
        prevBtn: document.getElementById('prevBtn'),
        flipBtn: document.getElementById('flipBtn'),
        nextBtn: document.getElementById('nextBtn'),
        
        // Modal elements
        modal: document.getElementById('modal'),
        modalTitle: document.getElementById('modalTitle'),
        modalBody: document.querySelector('.modal-body'),
        modalCloseBtn: document.getElementById('modalCloseBtn'),
        modalBackdrop: document.querySelector('.modal-backdrop')
    };
}

// ===================================
// EVENT LISTENERS
// ===================================
/**
 * Initialize all event listeners
 * Using event delegation where appropriate to prevent memory leaks
 */
function initializeEventListeners() {
    // Header actions
    elements.newDeckBtn.addEventListener('click', openNewDeckModal);
    
    // Toolbar actions
    elements.newCardBtn.addEventListener('click', openNewCardModal);
    elements.shuffleBtn.addEventListener('click', shuffleDeck);
    elements.searchInput.addEventListener('input', debounce(handleSearch, 300));
    
    // Study controls
    elements.prevBtn.addEventListener('click', previousCard);
    elements.flipBtn.addEventListener('click', flipCard);
    elements.nextBtn.addEventListener('click', nextCard);
    
    // Modal controls
    elements.modalCloseBtn.addEventListener('click', closeModal);
    elements.modalBackdrop.addEventListener('click', closeModal);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Event delegation for deck list (prevents duplicate listeners)
    elements.deckList.addEventListener('click', handleDeckListClick);
}

/**
 * Handle all deck list interactions via event delegation
 * AI FIX: Using delegation instead of adding listeners to each item
 */
function handleDeckListClick(e) {
    const deckItem = e.target.closest('.deck-item');
    if (!deckItem) return;
    
    const deckId = deckItem.dataset.deckId;
    
    // Check which action was clicked
    if (e.target.closest('.deck-edit-btn')) {
        openEditDeckModal(deckId);
    } else if (e.target.closest('.deck-delete-btn')) {
        deleteDeck(deckId);
    } else {
        // Click on deck item itself - select it
        selectDeck(deckId);
    }
}

/**
 * Handle keyboard shortcuts for study mode
 * Space: flip card, Arrow keys: navigate, Esc: close modal
 */
function handleKeyboardShortcuts(e) {
    // Don't trigger shortcuts when typing in inputs
    if (e.target.matches('input, textarea')) return;
    
    // Close modal with Escape
    if (e.key === 'Escape' && !elements.modal.hidden) {
        closeModal();
        return;
    }
    
    // Only enable study shortcuts when a deck is active
    if (!appState.activeDeckId) return;
    
    switch(e.key) {
        case ' ':  // Space bar
            e.preventDefault();
            flipCard();
            break;
        case 'ArrowLeft':
            e.preventDefault();
            previousCard();
            break;
        case 'ArrowRight':
            e.preventDefault();
            nextCard();
            break;
    }
}

// ===================================
// MODAL MANAGEMENT
// ===================================
/**
 * Open modal with focus trap
 * Stores the element that opened modal to return focus later
 */
let modalOpener = null;

function openModal(title, content) {
    // Store the element that opened the modal
    modalOpener = document.activeElement;
    
    // Set modal content
    elements.modalTitle.textContent = title;
    elements.modalBody.innerHTML = content;
    
    // Show modal
    elements.modal.hidden = false;
    
    // Focus first input or close button
    setTimeout(() => {
        const firstInput = elements.modalBody.querySelector('input, textarea');
        if (firstInput) {
            firstInput.focus();
        } else {
            elements.modalCloseBtn.focus();
        }
    }, 100);
    
    // Trap focus within modal
    trapFocus(elements.modal);
}

/**
 * Close modal and return focus to opener
 * AI IMPROVEMENT: Proper focus management for accessibility
 */
function closeModal() {
    elements.modal.hidden = true;
    
    // Return focus to element that opened modal
    if (modalOpener) {
        modalOpener.focus();
        modalOpener = null;
    }
    
    // Remove focus trap
    removeFocusTrap();
}

/**
 * Trap focus within modal for accessibility
 * Ensures Tab key cycles only through modal elements
 */
let focusTrapHandler = null;

function trapFocus(modalElement) {
    focusTrapHandler = (e) => {
        if (e.key !== 'Tab') return;
        
        const focusableElements = modalElement.querySelectorAll(
            'button, input, textarea, select, a[href]'
        );
        
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        if (e.shiftKey) {  // Shift + Tab
            if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
            }
        } else {  // Tab
            if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
            }
        }
    };
    
    document.addEventListener('keydown', focusTrapHandler);
}

/**
 * Remove focus trap when modal closes
 */
function removeFocusTrap() {
    if (focusTrapHandler) {
        document.removeEventListener('keydown', focusTrapHandler);
        focusTrapHandler = null;
    }
}

// ===================================
// DECK CRUD OPERATIONS
// ===================================

/**
 * Open modal to create new deck
 */
function openNewDeckModal() {
    const formHTML = `
        <form id="deckForm" class="modal-form">
            <div class="form-group">
                <label for="deckName" class="form-label">Deck Name <span style="color: var(--color-danger);">*</span></label>
                <input 
                    type="text" 
                    id="deckName" 
                    class="form-input" 
                    placeholder="e.g., Spanish Vocabulary"
                    required
                    minlength="1"
                    maxlength="50"
                    autocomplete="off"
                    aria-describedby="deckNameHelp deckNameError"
                >
                <small id="deckNameHelp" style="color: var(--color-text-secondary);">Maximum 50 characters</small>
                <span id="deckNameError" class="form-error" role="alert"></span>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-control" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Deck</button>
            </div>
        </form>
    `;
    
    openModal('Create New Deck', formHTML);
    
    const nameInput = document.getElementById('deckName');
    const errorSpan = document.getElementById('deckNameError');
    
    // Real-time validation feedback
    nameInput.addEventListener('input', () => {
        const value = nameInput.value.trim();
        if (value.length === 0) {
            errorSpan.textContent = '';
        } else if (value.length > 50) {
            errorSpan.textContent = 'Name is too long';
            nameInput.setCustomValidity('Name is too long');
        } else {
            errorSpan.textContent = '';
            nameInput.setCustomValidity('');
        }
    });
    
    // Handle form submission
    document.getElementById('deckForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = nameInput.value.trim();
        
        // Validate input
        if (!name) {
            errorSpan.textContent = 'Deck name is required';
            nameInput.focus();
            return;
        }
        
        if (name.length > 50) {
            errorSpan.textContent = 'Name must be 50 characters or less';
            nameInput.focus();
            return;
        }
        
        // Check for duplicate names
        const isDuplicate = appState.decks.some(deck => 
            deck.name.toLowerCase() === name.toLowerCase()
        );
        
        if (isDuplicate) {
            errorSpan.textContent = 'A deck with this name already exists';
            nameInput.focus();
            return;
        }
        
        createDeck(name);
        closeModal();
    });
}

/**
 * Create a new deck and add to state
 * AI FIX: Using UUID for unique IDs instead of timestamps
 */
function createDeck(name) {
    const newDeck = {
        id: generateId(),
        name: name,
        createdAt: Date.now()
    };
    
    appState.decks.push(newDeck);
    appState.cardsByDeckId[newDeck.id] = [];
    appState.activeDeckId = newDeck.id;
    
    saveState();
    renderApp();
    
    console.log('✅ Deck created:', newDeck);
}

/**
 * Open modal to edit existing deck
 */
function openEditDeckModal(deckId) {
    const deck = appState.decks.find(d => d.id === deckId);
    if (!deck) return;
    
    const formHTML = `
        <form id="editDeckForm" class="modal-form">
            <div class="form-group">
                <label for="editDeckName" class="form-label">Deck Name</label>
                <input 
                    type="text" 
                    id="editDeckName" 
                    class="form-input" 
                    value="${escapeHtml(deck.name)}"
                    required
                    maxlength="50"
                >
                <span id="editDeckNameError" class="form-error"></span>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-control" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Changes</button>
            </div>
        </form>
    `;
    
    openModal('Edit Deck', formHTML);
    
    // Handle form submission
    document.getElementById('editDeckForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('editDeckName');
        const errorSpan = document.getElementById('editDeckNameError');
        const name = nameInput.value.trim();
        
        if (!name) {
            errorSpan.textContent = 'Deck name is required';
            nameInput.focus();
            return;
        }
        
        updateDeck(deckId, name);
        closeModal();
    });
}

/**
 * Update deck name
 */
function updateDeck(deckId, newName) {
    const deck = appState.decks.find(d => d.id === deckId);
    if (deck) {
        deck.name = newName;
        saveState();
        renderApp();
        console.log('✅ Deck updated:', deck);
    }
}

/**
 * Delete deck after confirmation
 * AI FIX: Using native confirm dialog, could be improved with custom modal
 */
function deleteDeck(deckId) {
    const deck = appState.decks.find(d => d.id === deckId);
    if (!deck) return;
    
    const cardCount = appState.cardsByDeckId[deckId]?.length || 0;
    const message = cardCount > 0 
        ? `Delete "${deck.name}" and its ${cardCount} card(s)?`
        : `Delete "${deck.name}"?`;
    
    if (!confirm(message)) return;
    
    // Remove deck and its cards
    appState.decks = appState.decks.filter(d => d.id !== deckId);
    delete appState.cardsByDeckId[deckId];
    
    // Clear active deck if it was deleted
    if (appState.activeDeckId === deckId) {
        appState.activeDeckId = appState.decks[0]?.id || null;
        resetStudyState();
    }
    
    saveState();
    renderApp();
    
    console.log('✅ Deck deleted:', deck);
}

/**
 * Select a deck and enter study mode
 */
function selectDeck(deckId) {
    appState.activeDeckId = deckId;
    resetStudyState();
    saveState();
    renderApp();
    
    console.log('✅ Deck selected:', deckId);
}

// ===================================
// CARD CRUD OPERATIONS
// ===================================

/**
 * Open modal to create new card in active deck
 */
function openNewCardModal() {
    if (!appState.activeDeckId) return;
    
    const formHTML = `
        <form id="cardForm" class="modal-form">
            <div class="form-group">
                <label for="cardFront" class="form-label">Front (Question) <span style="color: var(--color-danger);">*</span></label>
                <textarea 
                    id="cardFront" 
                    class="form-textarea" 
                    placeholder="e.g., What is the capital of France?"
                    required
                    minlength="1"
                    maxlength="500"
                    aria-describedby="cardFrontHelp cardFrontError"
                ></textarea>
                <small id="cardFrontHelp" style="color: var(--color-text-secondary);"><span id="frontCount">0</span>/500 characters</small>
                <span id="cardFrontError" class="form-error" role="alert"></span>
            </div>
            <div class="form-group">
                <label for="cardBack" class="form-label">Back (Answer) <span style="color: var(--color-danger);">*</span></label>
                <textarea 
                    id="cardBack" 
                    class="form-textarea" 
                    placeholder="e.g., Paris"
                    required
                    minlength="1"
                    maxlength="500"
                    aria-describedby="cardBackHelp cardBackError"
                ></textarea>
                <small id="cardBackHelp" style="color: var(--color-text-secondary);"><span id="backCount">0</span>/500 characters</small>
                <span id="cardBackError" class="form-error" role="alert"></span>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-control" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Card</button>
            </div>
        </form>
    `;
    
    openModal('Create New Card', formHTML);
    
    const frontInput = document.getElementById('cardFront');
    const backInput = document.getElementById('cardBack');
    const frontCount = document.getElementById('frontCount');
    const backCount = document.getElementById('backCount');
    
    // Character counters
    frontInput.addEventListener('input', () => {
        frontCount.textContent = frontInput.value.length;
        if (frontInput.value.length > 450) {
            frontCount.style.color = 'var(--color-danger)';
        } else {
            frontCount.style.color = 'var(--color-text-secondary)';
        }
    });
    
    backInput.addEventListener('input', () => {
        backCount.textContent = backInput.value.length;
        if (backInput.value.length > 450) {
            backCount.style.color = 'var(--color-danger)';
        } else {
            backCount.style.color = 'var(--color-text-secondary)';
        }
    });
    
    // Handle form submission
    document.getElementById('cardForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const front = frontInput.value.trim();
        const back = backInput.value.trim();
        
        // Validate inputs
        if (!front) {
            document.getElementById('cardFrontError').textContent = 'Front is required';
            frontInput.focus();
            return;
        }
        
        if (front.length > 500) {
            document.getElementById('cardFrontError').textContent = 'Front must be 500 characters or less';
            frontInput.focus();
            return;
        }
        
        if (!back) {
            document.getElementById('cardBackError').textContent = 'Back is required';
            backInput.focus();
            return;
        }
        
        if (back.length > 500) {
            document.getElementById('cardBackError').textContent = 'Back must be 500 characters or less';
            backInput.focus();
            return;
        }
        
        createCard(front, back);
        closeModal();
    });
}

/**
 * Create a new card in the active deck
 */
function createCard(front, back) {
    if (!appState.activeDeckId) return;
    
    const newCard = {
        id: generateId(),
        front: front,
        back: back,
        updatedAt: Date.now()
    };
    
    if (!appState.cardsByDeckId[appState.activeDeckId]) {
        appState.cardsByDeckId[appState.activeDeckId] = [];
    }
    
    appState.cardsByDeckId[appState.activeDeckId].push(newCard);
    
    // Update study order to include new card
    resetStudyState();
    
    saveState();
    renderApp();
    
    console.log('✅ Card created:', newCard);
}

/**
 * Open modal to edit existing card
 * This function will be called from card display
 */
function openEditCardModal(cardId) {
    if (!appState.activeDeckId) return;
    
    const cards = appState.cardsByDeckId[appState.activeDeckId];
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    
    const formHTML = `
        <form id="editCardForm" class="modal-form">
            <div class="form-group">
                <label for="editCardFront" class="form-label">Front (Question)</label>
                <textarea 
                    id="editCardFront" 
                    class="form-textarea" 
                    required
                    maxlength="500"
                >${escapeHtml(card.front)}</textarea>
                <span id="editCardFrontError" class="form-error"></span>
            </div>
            <div class="form-group">
                <label for="editCardBack" class="form-label">Back (Answer)</label>
                <textarea 
                    id="editCardBack" 
                    class="form-textarea" 
                    required
                    maxlength="500"
                >${escapeHtml(card.back)}</textarea>
                <span id="editCardBackError" class="form-error"></span>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-danger" onclick="deleteCardFromModal('${cardId}')">Delete Card</button>
                <button type="button" class="btn btn-control" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Changes</button>
            </div>
        </form>
    `;
    
    openModal('Edit Card', formHTML);
    
    // Handle form submission
    document.getElementById('editCardForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const frontInput = document.getElementById('editCardFront');
        const backInput = document.getElementById('editCardBack');
        const front = frontInput.value.trim();
        const back = backInput.value.trim();
        
        if (!front || !back) {
            if (!front) document.getElementById('editCardFrontError').textContent = 'Front is required';
            if (!back) document.getElementById('editCardBackError').textContent = 'Back is required';
            return;
        }
        
        updateCard(cardId, front, back);
        closeModal();
    });
}

/**
 * Update an existing card
 */
function updateCard(cardId, newFront, newBack) {
    if (!appState.activeDeckId) return;
    
    const cards = appState.cardsByDeckId[appState.activeDeckId];
    const card = cards.find(c => c.id === cardId);
    
    if (card) {
        card.front = newFront;
        card.back = newBack;
        card.updatedAt = Date.now();
        
        saveState();
        renderApp();
        
        console.log('✅ Card updated:', card);
    }
}

/**
 * Delete card (called from modal)
 * Need to make this global for onclick handler
 */
window.deleteCardFromModal = function(cardId) {
    deleteCard(cardId);
    closeModal();
};

/**
 * Delete a card after confirmation
 */
function deleteCard(cardId) {
    if (!appState.activeDeckId) return;
    
    if (!confirm('Delete this card?')) return;
    
    const cards = appState.cardsByDeckId[appState.activeDeckId];
    appState.cardsByDeckId[appState.activeDeckId] = cards.filter(c => c.id !== cardId);
    
    // Adjust current index if needed
    const filteredCards = getFilteredCards();
    if (appState.ui.currentCardIndex >= filteredCards.length) {
        appState.ui.currentCardIndex = Math.max(0, filteredCards.length - 1);
    }
    
    saveState();
    renderApp();
    
    console.log('✅ Card deleted');
}

// ===================================
// STUDY MODE FUNCTIONS
// ===================================

/**
 * Reset study state when switching decks or after modifications
 */
function resetStudyState() {
    appState.ui.currentCardIndex = 0;
    appState.ui.isCardFlipped = false;
    appState.ui.searchQuery = '';
    appState.ui.isShuffled = false;
    
    // Initialize study order with all card IDs
    if (appState.activeDeckId) {
        const cards = appState.cardsByDeckId[appState.activeDeckId] || [];
        appState.ui.studyOrder = cards.map(c => c.id);
    } else {
        appState.ui.studyOrder = [];
    }
}

/**
 * Flip the current card
 */
function flipCard() {
    appState.ui.isCardFlipped = !appState.ui.isCardFlipped;
    
    const cardElement = document.querySelector('.study-card');
    if (cardElement) {
        cardElement.classList.toggle('is-flipped', appState.ui.isCardFlipped);
    }
}

/**
 * Navigate to previous card
 * AI FIX: Fixed off-by-one error at boundaries
 */
function previousCard() {
    const filteredCards = getFilteredCards();
    if (filteredCards.length === 0) return;
    
    appState.ui.currentCardIndex = (appState.ui.currentCardIndex - 1 + filteredCards.length) % filteredCards.length;
    appState.ui.isCardFlipped = false;
    
    renderCardDisplay();
}

/**
 * Navigate to next card
 */
function nextCard() {
    const filteredCards = getFilteredCards();
    if (filteredCards.length === 0) return;
    
    appState.ui.currentCardIndex = (appState.ui.currentCardIndex + 1) % filteredCards.length;
    appState.ui.isCardFlipped = false;
    
    renderCardDisplay();
}

/**
 * Shuffle the deck for current study session
 * AI IMPROVEMENT: Doesn't mutate original data, only view order
 */
function shuffleDeck() {
    if (!appState.activeDeckId) return;
    
    const cards = appState.cardsByDeckId[appState.activeDeckId] || [];
    if (cards.length === 0) return;
    
    // Fisher-Yates shuffle algorithm
    const shuffled = [...cards.map(c => c.id)];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    appState.ui.studyOrder = shuffled;
    appState.ui.currentCardIndex = 0;
    appState.ui.isCardFlipped = false;
    appState.ui.isShuffled = true;
    
    renderApp();
    
    console.log('🔀 Deck shuffled');
}

/**
 * Handle search input with debouncing
 * AI IMPROVEMENT: Debounced to avoid excessive filtering
 */
function handleSearch(e) {
    appState.ui.searchQuery = e.target.value.toLowerCase();
    appState.ui.currentCardIndex = 0;
    appState.ui.isCardFlipped = false;
    
    renderApp();
}

/**
 * Get filtered cards based on search query
 * Returns cards in current study order, filtered by search
 */
function getFilteredCards() {
    if (!appState.activeDeckId) return [];
    
    const cards = appState.cardsByDeckId[appState.activeDeckId] || [];
    const query = appState.ui.searchQuery.trim();
    
    // Get cards in current study order
    let orderedCards = appState.ui.studyOrder
        .map(id => cards.find(c => c.id === id))
        .filter(c => c !== undefined);
    
    // If no study order set, use original order
    if (orderedCards.length === 0) {
        orderedCards = cards;
    }
    
    // Apply search filter if query exists
    if (query) {
        return orderedCards.filter(card => 
            card.front.toLowerCase().includes(query) || 
            card.back.toLowerCase().includes(query)
        );
    }
    
    return orderedCards;
}

// ===================================
// RENDERING FUNCTIONS
// ===================================

/**
 * Main render function - updates entire UI
 * AI REFACTOR: Separated into smaller, focused render functions
 */
function renderApp() {
    renderDeckList();
    renderToolbar();
    renderCardDisplay();
    updateControlStates();
}

/**
 * Render the deck list in sidebar
 */
function renderDeckList() {
    const deckListHTML = appState.decks.length > 0
        ? appState.decks.map(deck => {
            const isActive = deck.id === appState.activeDeckId;
            const cardCount = appState.cardsByDeckId[deck.id]?.length || 0;
            
            return `
                <div class="deck-item ${isActive ? 'active' : ''}" data-deck-id="${deck.id}" tabindex="0">
                    <div class="deck-item-name">
                        ${escapeHtml(deck.name)}
                        <small style="display: block; opacity: 0.7; font-size: 0.875rem;">
                            ${cardCount} card${cardCount !== 1 ? 's' : ''}
                        </small>
                    </div>
                    <div class="deck-item-actions">
                        <button class="deck-item-btn deck-edit-btn" aria-label="Edit deck" title="Edit">
                            ✏️
                        </button>
                        <button class="deck-item-btn deck-delete-btn" aria-label="Delete deck" title="Delete">
                            🗑️
                        </button>
                    </div>
                </div>
            `;
        }).join('')
        : '<div class="empty-state"><p>No decks yet. Create one to get started!</p></div>';
    
    elements.deckList.innerHTML = deckListHTML;
}

/**
 * Render toolbar with deck title and search
 */
function renderToolbar() {
    if (appState.activeDeckId) {
        const deck = appState.decks.find(d => d.id === appState.activeDeckId);
        elements.deckTitle.textContent = deck ? deck.name : 'Unknown Deck';
    } else {
        elements.deckTitle.textContent = 'Select a deck to begin';
    }
}

/**
 * Render the card display area
 * AI FIX: Properly resets flip state when navigating
 * ENHANCEMENT: Added aria-live region for screen reader announcements
 */
function renderCardDisplay() {
    if (!appState.activeDeckId) {
        elements.cardDisplay.innerHTML = `
            <div class="empty-state">
                <p>Create a deck and add cards to start studying!</p>
            </div>
        `;
        elements.cardCounter.textContent = '';
        return;
    }
    
    const filteredCards = getFilteredCards();
    
    if (filteredCards.length === 0) {
        const message = appState.ui.searchQuery 
            ? 'No cards match your search'
            : 'No cards in this deck yet';
        
        elements.cardDisplay.innerHTML = `
            <div class="empty-state">
                <p>${message}</p>
                ${!appState.ui.searchQuery ? '<p style="margin-top: 1rem;"><button class="btn btn-primary" onclick="document.getElementById(\'newCardBtn\').click()">Add First Card</button></p>' : ''}
            </div>
        `;
        elements.cardCounter.textContent = '';
        return;
    }
    
    // Get current card
    const currentCard = filteredCards[appState.ui.currentCardIndex];
    
    // Render card with flip animation
    elements.cardDisplay.innerHTML = `
        <div class="study-card ${appState.ui.isCardFlipped ? 'is-flipped' : ''}" 
             onclick="flipCard()"
             role="region"
             aria-label="Study card"
             tabindex="0">
            <div class="card-face card-face-front">
                <span class="card-face-label">Front</span>
                <div class="card-face-content">${escapeHtml(currentCard.front)}</div>
            </div>
            <div class="card-face card-face-back">
                <span class="card-face-label">Back</span>
                <div class="card-face-content">${escapeHtml(currentCard.back)}</div>
            </div>
        </div>
        <div style="text-align: center; margin-top: 1rem;">
            <button class="btn btn-control" onclick="openEditCardModal('${currentCard.id}')">
                ✏️ Edit Card
            </button>
        </div>
    `;
    
    // Update counter
    const totalCards = appState.cardsByDeckId[appState.activeDeckId]?.length || 0;
    const counterText = appState.ui.searchQuery 
        ? `${appState.ui.currentCardIndex + 1} / ${filteredCards.length} (${totalCards} total)`
        : `${appState.ui.currentCardIndex + 1} / ${filteredCards.length}`;
    
    elements.cardCounter.textContent = counterText;
    
    // Announce to screen readers
    announceCardChange();
}

/**
 * Update button states based on current context
 */
function updateControlStates() {
    const hasDeck = appState.activeDeckId !== null;
    const hasCards = hasDeck && getFilteredCards().length > 0;
    
    // Enable/disable buttons
    elements.newCardBtn.disabled = !hasDeck;
    elements.searchInput.disabled = !hasDeck;
    elements.shuffleBtn.disabled = !hasCards;
    elements.prevBtn.disabled = !hasCards;
    elements.flipBtn.disabled = !hasCards;
    elements.nextBtn.disabled = !hasCards;
    
    // Update shuffle button text
    if (appState.ui.isShuffled) {
        elements.shuffleBtn.textContent = '🔀 Shuffled';
    } else {
        elements.shuffleBtn.textContent = '🔀 Shuffle';
    }
}

// ===================================
// LOCALSTORAGE PERSISTENCE
// ===================================

/**
 * Save current state to LocalStorage
 * AI IMPROVEMENT: Added versioning for future compatibility
 */
function saveState() {
    try {
        const stateToSave = {
            version: 1,
            decks: appState.decks,
            cardsByDeckId: appState.cardsByDeckId,
            activeDeckId: appState.activeDeckId,
            timestamp: Date.now()
        };
        
        localStorage.setItem('flashcardsAppState', JSON.stringify(stateToSave));
        console.log('💾 State saved to LocalStorage');
    } catch (error) {
        console.error('❌ Error saving state:', error);
        // Could show user notification here
    }
}

/**
 * Load state from LocalStorage
 * AI FIX: Added safe parsing with fallback to prevent crashes
 */
function loadState() {
    try {
        const savedState = localStorage.getItem('flashcardsAppState');
        
        if (savedState) {
            const parsed = JSON.parse(savedState);
            
            // Restore data
            appState.decks = parsed.decks || [];
            appState.cardsByDeckId = parsed.cardsByDeckId || {};
            appState.activeDeckId = parsed.activeDeckId || null;
            
            // Initialize UI state
            resetStudyState();
            
            console.log('📂 State loaded from LocalStorage');
        } else {
            console.log('📂 No saved state found, starting fresh');
        }
    } catch (error) {
        console.error('❌ Error loading state:', error);
        // Initialize with empty state on error
        appState.decks = [];
        appState.cardsByDeckId = {};
        appState.activeDeckId = null;
    }
}

// ===================================
// UTILITY FUNCTIONS
// ===================================

/**
 * Generate unique ID for decks and cards
 * AI IMPROVEMENT: Using more robust UUID-like generation
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

/**
 * Escape HTML to prevent XSS attacks
 * AI SECURITY FIX: Properly sanitize user input
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Debounce function to limit execution rate
 * Used for search input to avoid excessive filtering
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Announce card changes to screen readers
 * ACCESSIBILITY ENHANCEMENT: Dynamic content announcements
 */
function announceCardChange() {
    const filteredCards = getFilteredCards();
    if (filteredCards.length === 0) return;
    
    const currentCard = filteredCards[appState.ui.currentCardIndex];
    const side = appState.ui.isCardFlipped ? 'Back' : 'Front';
    const content = appState.ui.isCardFlipped ? currentCard.back : currentCard.front;
    const announcement = `Card ${appState.ui.currentCardIndex + 1} of ${filteredCards.length}. ${side}: ${content}`;
    
    // Create or update live region
    let liveRegion = document.getElementById('sr-live-region');
    if (!liveRegion) {
        liveRegion = document.createElement('div');
        liveRegion.id = 'sr-live-region';
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.setAttribute('aria-atomic', 'true');
        liveRegion.classList.add('sr-only');
        document.body.appendChild(liveRegion);
    }
    
    liveRegion.textContent = announcement;
}

// ===================================
// GLOBAL EXPORTS FOR ONCLICK HANDLERS
// ===================================
// Some functions need to be globally accessible for inline handlers
// This is not ideal but acceptable for a small app
// Better approach would be full event delegation

window.closeModal = closeModal;
window.flipCard = flipCard;
window.openEditCardModal = openEditCardModal;
