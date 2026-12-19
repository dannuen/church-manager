<script lang="ts">
  // Thin line icons for the rail and empty tiles, by module id. Unknown ids get no icon.
  let { name, size = 22 }: { name: string; size?: number } = $props()
  const PATHS: Record<string, string> = {
    home: 'M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z',
    people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.2 2.5 3.5 5.2',
    'care-week': 'M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z',
    'roster-week': 'M4.5 6.5A1.5 1.5 0 0 1 6 5h12a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19zM4.5 10h15M8.5 3v4M15.5 3v4M8 13.5h2M14 13.5h2M8 17h2',
    money: 'M3.5 7.5A1.5 1.5 0 0 1 5 6h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 9v.01M17.5 15v.01',
    families: 'M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M9.5 14.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM14.5 14.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM7.5 20c.3-2 1-3 2-3s1.7 1 2 3M12.5 20c.3-2 1-3 2-3s1.7 1 2 3',
    'chiphai-list': 'M12 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM5.5 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18.5 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 8.5v3M12 11.5l-5 2.5M12 11.5l5 2.5M2.5 20.5c.4-1.6 1.6-2.5 3-2.5s2.6.9 3 2.5M15.5 20.5c.4-1.6 1.6-2.5 3-2.5s2.6.9 3 2.5',
    // Three linked rings: groups that serve together.
    ministries: 'M8 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM16 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 17.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM4 20.5h16',
    // A shield with a check: the church board (Ban Chấp sự).
    bcs: 'M12 3.5 5 6v5.5c0 4.2 3 7.7 7 9 4-1.3 7-4.8 7-9V6zM9 12l2 2 4-4',
    // A heart: Thăm viếng (care), the same shape as the Thăm tuần này tile.
    care: 'M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z',
    // A calendar page with lines of names: Lịch phục vụ (plan 10a).
    roster: 'M4.5 6.5A1.5 1.5 0 0 1 6 5h12a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19zM4.5 10h15M8.5 3v4M15.5 3v4M8 14h8M8 17.5h5',
    // A gear: Cài đặt.
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
    // A page with a folded corner: Tài liệu.
    documents: 'M6.5 3.5h7.5l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5h-10.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5zM14 3.5V8h4.5M8.5 12.5h7M8.5 16h5',
    // An open book: Lịch sử Hội Thánh.
    history: 'M12 6.5c-1.8-1.3-4.3-2-7.5-2v13c3.2 0 5.7.7 7.5 2 1.8-1.3 4.3-2 7.5-2v-13c-3.2 0-5.7.7-7.5 2zM12 6.5v13M7 8.5c1 .1 2 .4 2.8.8M7 11.5c1 .1 2 .4 2.8.8',
    // A picture frame with a hill and a sun: Ảnh & Video.
    photos: 'M4.5 5.5A1.5 1.5 0 0 1 6 4h12a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5zM4.5 16l4.5-4.5 4 4 2.5-2.5 4 4M15 10.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z',
    lists: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01',
    swap: 'M7 4 3.5 7.5 7 11M3.5 7.5H16M17 13l3.5 3.5L17 20M20.5 16.5H8',
    edit: 'M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17zM14 8l3 3',
    folder: 'M3.5 7A1.5 1.5 0 0 1 5 5.5h4.2l2 2H19A1.5 1.5 0 0 1 20.5 9v9a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z',
    plus: 'M12 5v14M5 12h14',
    chevron: 'M9.5 6l6 6-6 6',
    church: 'M12 2.5v4M10 4.5h4M12 6.5l-6 5V20.5h12V11.5zM4 20.5h16M10.5 20.5v-4a1.5 1.5 0 0 1 3 0v4'
  }
</script>

{#if PATHS[name]}
  <svg class="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
{/if}
