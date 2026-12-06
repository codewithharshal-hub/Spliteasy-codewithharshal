export const GROUP_TYPES = [
    { id: 'trip', label: 'Trip', emoji: '✈️', hint: 'e.g. Goa Trip' },
    { id: 'mess', label: 'Hostel mess', emoji: '🍛', hint: 'e.g. Block B Mess' },
    { id: 'rent', label: 'Flat rent', emoji: '🏠', hint: 'e.g. Andheri Flat' },
    { id: 'party', label: 'Birthday party', emoji: '🎂', hint: "e.g. Rahul's Birthday" },
    { id: 'custom', label: 'Custom', emoji: '✏️', hint: 'What is it for?' },
]

// Groups saved before types existed get a neutral icon
export const iconOf = (group) => GROUP_TYPES.find((t) => t.id === group.type)?.emoji ?? '👥'