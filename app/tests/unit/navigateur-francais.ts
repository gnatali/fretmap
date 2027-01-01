// jsdom se présente en anglais (en-US) : les tests cherchent les textes français, sauf mention contraire.
Object.defineProperty(navigator, 'languages', { configurable: true, get: () => ['fr-FR'] });
