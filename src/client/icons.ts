// Line icons for the survival HUD: one stroke weight, 24 px grid, currentColor.
const svg=(body:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

export const icons={
 food:svg('<path d="M12 7.6c-2.6-1.9-7-1-7 3.6 0 4.2 3.1 8.6 5 8.6.9 0 1.3-.5 2-.5s1.1.5 2 .5c1.9 0 5-4.4 5-8.6 0-4.6-4.4-5.5-7-3.6z"/><path d="M12 7.5c0-2 1-3.5 2.6-4.3"/>'),
 water:svg('<path d="M12 3.2C9 7.6 6.2 10.9 6.2 14.6a5.8 5.8 0 0 0 11.6 0C17.8 10.9 15 7.6 12 3.2z"/><path d="M9.4 15.2a2.7 2.7 0 0 0 2.4 2.5"/>'),
 warmth:svg('<path d="M12 3c.9 3.3 4.9 5.4 4.9 10.1a4.9 4.9 0 0 1-9.8 0c0-2.5 1.4-4.1 2.4-5 .3 1.6 1.1 2.6 2.1 3C10.9 8.6 11.4 5.6 12 3z"/>'),
 cold:svg('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'),
 clean:svg('<circle cx="9" cy="14" r="4.6"/><circle cx="16.4" cy="8" r="2.8"/><circle cx="17.6" cy="16.2" r="1.6"/><path d="M7 12.4a2.2 2.2 0 0 1 2-1.4"/>'),
 energy:svg('<path d="M13.2 2.8 5.6 13.1h5.6l-1 8.1 7.6-10.3h-5.6l1-8.1z"/>'),
 match:svg('<path d="M7 20 16.5 8.5"/><path d="M17.4 3.6c1.6 1.1 2.4 2.6 1.6 4.1-.7 1.3-2.4 1.6-3.5.8-1.2-.9-1.2-2.6-.3-3.6.6-.6 1.4-.6 2.2-1.3z"/>'),
 wood:svg('<ellipse cx="6.5" cy="12" rx="2.6" ry="4.2"/><path d="M6.5 7.8h11c1.4 0 2.6 1.9 2.6 4.2s-1.2 4.2-2.6 4.2h-11"/><path d="M6.5 10.6v2.8"/>'),
 metal:svg('<path d="M4 9.5 12 5l8 4.5v5L12 19l-8-4.5z"/><path d="M4 9.5 12 14l8-4.5M12 14v5"/>'),
 fire:svg('<path d="M12 3.5c.8 2.8 4.2 4.5 4.2 8.4a4.2 4.2 0 0 1-8.4 0c0-2.1 1.2-3.4 2-4.2.3 1.3.9 2.2 1.8 2.5-.3-2.3.1-4.8.4-6.7z"/><path d="M5 20.5 19 17M5 17l14 3.5"/>'),
 tent:svg('<path d="M12 4 3 20h18L12 4z"/><path d="M12 4v16M9.5 20 12 14l2.5 6"/>'),
 eat:svg('<path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11"/><path d="M16.5 21V3c-2 1.3-3 4-3 7 0 1.6 1.3 2.5 3 2.5"/>'),
 drink:svg('<path d="M9 3h6M10 3v3.5L7.5 10v9.3c0 .9.7 1.7 1.7 1.7h5.6c1 0 1.7-.8 1.7-1.7V10L14 6.5V3"/><path d="M7.5 13.5h9"/>'),
 torch:svg('<path d="M8.5 3h7l-1 5.5v11a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 19.5v-11z"/><path d="M9.4 8.5h5.2M12 12v2.5"/>'),
 bag:svg('<path d="M6 8.5h12l-1 12H7l-1-12z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/><path d="M9.5 13h5"/>'),
}
export type IconId=keyof typeof icons
