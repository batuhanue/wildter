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
 fire:svg('<path class="flame" d="M12 3c1 3.6 5 5.6 5 10.4a5 5 0 0 1-10 0c0-2.4 1.3-3.9 2.4-4.9.3 1.5 1 2.4 1.9 2.8C11 8.5 11.3 5.7 12 3z"/><path d="M6 21h12"/>'),
 tent:svg('<path d="M12 5 3.5 19h17z"/><path class="flap" d="M12 11v8M12 11l4 8"/>'),
 eat:svg('<path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11"/><path d="M16.5 21V3c-2 1.3-3 4-3 7 0 1.6 1.3 2.5 3 2.5"/>'),
 drink:svg('<path d="M9 3h6M10 3v3.5L7.5 10v9.3c0 .9.7 1.7 1.7 1.7h5.6c1 0 1.7-.8 1.7-1.7V10L14 6.5V3"/><path d="M7.5 13.5h9"/>'),
 torch:svg('<path d="M8.5 3h7l-1 5.5v11a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 19.5v-11z"/><path d="M9.4 8.5h5.2M12 12v2.5"/>'),
 bag:svg('<path d="M6 8.5h12l-1 12H7l-1-12z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/><path d="M9.5 13h5"/>'),
 bottle:svg('<path d="M10 3h4v3.500l2 3V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9.500l2-3z"/>'),
 tick:svg('<path d="m5 12.5 4.600 4.600L19 7.500"/>'),
 cross:svg('<path d="m7 7 10 10M17 7 7 17"/>'),
 list:svg('<path d="M9.500 6.500H20M9.500 12H20M9.500 17.500H20"/><path d="m3.500 6.300 1.200 1.200 2-2.200M3.500 11.800l1.200 1.200 2-2.200M4 17.500h2"/>'),
 twig:svg('<path d="M4 19.500 19.500 5M9.500 14.400 8.700 8.500M13.500 10.600l6 1.200"/><path d="M6 21 20 13.500"/>'),
 pipe:svg('<path d="M4.200 17.200 16.700 4.700l2.600 2.600L6.800 19.800z"/><ellipse cx="18" cy="6" rx="1" ry="2" transform="rotate(-45 18 6)"/><path d="m8.200 13.200 2.600 2.600"/>'),
 tarp:svg('<path d="M4 6.500q8 3.400 16 0-1.600 5.700 0 11-8-3-16 0 1.500-5.500 0-11z"/><path d="M4 6.500 2.500 5M20 6.500 21.500 5M4 17.500 2.500 19M20 17.500l1.500 1.500"/>'),
 can:svg('<path d="M6 8.500 9 6h8.500q1.500 0 1.500 1.500v12q0 1.500-1.500 1.500h-10Q6 21 6 19.500z"/><path d="M10 6V3.500h3.500V6M6 14.500h13"/>'),
 pot:svg('<path d="M5.500 9.500h13v8q0 2.500-2.500 2.500H8q-2.500 0-2.500-2.500zM3 11.500h2.500M18.500 11.500H21"/><path d="M9.500 6.500q1-1.200 0-2.500M14 6.500q1-1.200 0-2.500"/>'),
 fish:svg('<path d="M3.5 12c3-4.5 9-5.5 13 0-4 5.5-10 4.5-13 0zM16.5 12l4-3.500v7z"/><path d="M7.5 11.200h.01"/>'),
 rod:svg('<path d="M4 20 18 4M18 4c2.5 3 2.5 7 1 10"/><path d="M19 14a1.7 1.7 0 1 1-2.6 1.5"/><circle cx="8.5" cy="15" r="1.6"/>'),
 axe:svg('<path d="M5 20 15 7"/><path d="M12.5 4.500c3-1 6 .5 7.5 4-1.8-.3-3.3.2-4.5 1.500z"/>'),
 battery:svg('<rect x="7" y="6" width="10" height="15" rx="2"/><path d="M10 6V3.500h4V6M12.8 10l-2 3.500h2.600l-2 3.5"/>'),
 chair:svg('<path d="M6 4v9h10l2 8M6 13l-1 8M16 13l-3.500 8M6 8.500h8"/>'),
 lantern:svg('<path d="M9 9h6l1 9H8zM8 21h8M10 9V6h4v3M8.500 6a3.500 3.500 0 0 1 7 0"/><path d="M12 12v3"/>'),
 sun:svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.7 5.700l1.4 1.400M16.9 16.900l1.4 1.400M18.3 5.700l-1.4 1.400M7.1 16.900l-1.4 1.4"/>'),
 dusk:svg('<path d="M7.5 16a4.5 4.5 0 0 1 9 0M3 16h18M7 19.500h10M12 6v2.500M5 9.500l1.6 1.300M19 9.500l-1.6 1.3"/>'),
 moon:svg('<path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10z"/>'),
}
// Inventory item → icon.
export const itemIcons:Record<string,string>={matches:icons.match,wood:icons.wood,metal:icons.pipe,brush:icons.twig,tarp:icons.tarp,can:icons.can,pot:icons.pot,
 fruit:icons.food,fish:icons.fish,cookedFish:icons.eat,rod:icons.rod,axe:icons.axe,flashlight:icons.torch,battery:icons.battery,chair:icons.chair,lantern:icons.lantern}
export type IconId=keyof typeof icons
