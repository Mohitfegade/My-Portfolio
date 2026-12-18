export type ConsumptionBook = {
  id: string;
  title: string;
  author: string;
  subtitle?: string;
  note: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  url?: string;
  isQueueSlot?: boolean;
};

export type ConsumptionVideoSource = {
  id: string;
  url: string;
  videoId?: string;
  playlistId?: string;
  isPlaylist: boolean;
  fallbackTitle: string;
};

export type ConsumptionCreatorSource = {
  id: string;
  name: string;
  handle?: string;
  channelId?: string;
  url: string;
  ringColor: string;
};

export const consumptionData = {
  eyebrow: "04 / MY CONSUMPTION",
  headlineTop: "My",
  headlineBottom: "Consumption",
  intro:
    "A mix of videos, podcasts, music, comedy and books — this is what keeps me entertained, inspired and focused.",
  tagline: "Learn. Watch. Listen. Read. Grow.",
  booksSubtitle: "Stories, ideas and a little self-growth.",
  books: [
    {
      id: "book-atomic-habits",
      title: "Atomic Habits",
      author: "James Clear",
      subtitle: "Tiny Changes, Remarkable Results",
      note: "Featured on my book shelf — building a deep-dive video on practical systems and daily compounding.",
      bgColor: "#F6F1E7",
      textColor: "#18294A",
      accentColor: "#D4A037",
      url: "https://www.youtube.com/@mohitfegadeofficial",
    },
    {
      id: "book-slot-2",
      title: "Next Read",
      author: "Queue",
      subtitle: "2027 Reading List",
      note: "Reserved shelf slot — add the next book title and takeaway in data/consumption.ts.",
      bgColor: "#F9D423",
      textColor: "#151515",
      accentColor: "#151515",
      isQueueSlot: true,
    },
    {
      id: "book-slot-3",
      title: "Tech & Systems",
      author: "Queue",
      subtitle: "Engineering Shelf",
      note: "Reserved shelf slot for architecture and full-stack engineering notes.",
      bgColor: "#DDE6F2",
      textColor: "#18294A",
      accentColor: "#2C5CC5",
      isQueueSlot: true,
    },
    {
      id: "book-slot-4",
      title: "Deep Work",
      author: "Queue",
      subtitle: "Focus Shelf",
      note: "Reserved shelf slot — update data/consumption.ts as new books are completed.",
      bgColor: "#FBE07A",
      textColor: "#151515",
      accentColor: "#8C6214",
      isQueueSlot: true,
    },
  ] satisfies ConsumptionBook[],

  videosSubtitle: "Short-form & long-form, mostly for fun and ideas.",
  videos: [
    {
      id: "cons-yt-1",
      url: "https://www.youtube.com/watch?v=FPjLn-q9ZzQ&list=PLHFj7BL6bfvUDiwMvJEjkDD63b4WVSnSh",
      videoId: "FPjLn-q9ZzQ",
      playlistId: "PLHFj7BL6bfvUDiwMvJEjkDD63b4WVSnSh",
      isPlaylist: true,
      fallbackTitle: "Curated YouTube Playlist #1",
    },
    {
      id: "cons-yt-2",
      url: "https://www.youtube.com/watch?v=YIszsqhLGIs",
      videoId: "YIszsqhLGIs",
      isPlaylist: false,
      fallbackTitle: "Saved Video #2",
    },
    {
      id: "cons-yt-3",
      url: "https://www.youtube.com/watch?v=U-CigH1AlAU&list=LL&index=3",
      videoId: "U-CigH1AlAU",
      isPlaylist: false,
      fallbackTitle: "Saved Video #3",
    },
    {
      id: "cons-yt-4",
      url: "https://www.youtube.com/watch?v=LhpZJwUboeI",
      videoId: "LhpZJwUboeI",
      isPlaylist: false,
      fallbackTitle: "Saved Video #4",
    },
    {
      id: "cons-yt-5",
      url: "https://www.youtube.com/watch?v=oPp4htuqDOs",
      videoId: "oPp4htuqDOs",
      isPlaylist: false,
      fallbackTitle: "Saved Video #5",
    },
    {
      id: "cons-yt-6",
      url: "https://www.youtube.com/watch?v=_ey_1I1aJ5w",
      videoId: "_ey_1I1aJ5w",
      isPlaylist: false,
      fallbackTitle: "Saved Video #6",
    },
    {
      id: "cons-yt-7",
      url: "https://www.youtube.com/watch?v=hNZ_pY2gpZ0",
      videoId: "hNZ_pY2gpZ0",
      isPlaylist: false,
      fallbackTitle: "Saved Video #7",
    },
    {
      id: "cons-yt-8",
      url: "https://www.youtube.com/watch?v=8PK7FtL0fzg",
      videoId: "8PK7FtL0fzg",
      isPlaylist: false,
      fallbackTitle: "Saved Video #8",
    },
    {
      id: "cons-yt-9",
      url: "https://youtube.com/playlist?list=PLolkn-YyiBY2ekBO-xp-FkL5d-gOOElGn&si=1L8FpjGW5QvQsA0N",
      playlistId: "PLolkn-YyiBY2ekBO-xp-FkL5d-gOOElGn",
      isPlaylist: true,
      fallbackTitle: "Curated YouTube Playlist #2",
    },
    {
      id: "cons-yt-10",
      url: "https://www.youtube.com/watch?v=N08LnQ77hGs",
      videoId: "N08LnQ77hGs",
      isPlaylist: false,
      fallbackTitle: "Saved Video #10",
    },
    {
      id: "cons-yt-11",
      url: "https://www.youtube.com/watch?v=XyWr0KlqFew",
      videoId: "XyWr0KlqFew",
      isPlaylist: false,
      fallbackTitle: "Saved Video #11",
    },
  ] satisfies ConsumptionVideoSource[],

  podcastsSubtitle: "Deep conversations and big ideas.",
  podcasts: [
    {
      id: "cons-pod-1",
      name: "Raj Shamani",
      handle: "@rajshamani",
      url: "https://www.youtube.com/@rajshamani",
      ringColor: "#2C5CC5",
    },
    {
      id: "cons-pod-2",
      name: "Prakhar Gupta",
      handle: "@ThePrakharGuptaXperience",
      url: "https://www.youtube.com/@ThePrakharGuptaXperience",
      ringColor: "#2FA866",
    },
    {
      id: "cons-pod-3",
      name: "Think School",
      handle: "@ThinkSchool",
      url: "https://www.youtube.com/@ThinkSchool",
      ringColor: "#D64B3C",
    },
    {
      id: "cons-pod-4",
      name: "Nikhil Kamath",
      handle: "@nikhil.kamath",
      url: "https://www.youtube.com/@nikhil.kamath",
      ringColor: "#E8A317",
    },
  ] satisfies ConsumptionCreatorSource[],

  musicSubtitle: "From beats to melodies, all vibes.",
  music: [
    {
      id: "cons-mus-1",
      name: "Seedhe Maut",
      channelId: "UCV9Mdim99sdyd56EqKJ52fg",
      url: "https://www.youtube.com/channel/UCV9Mdim99sdyd56EqKJ52fg",
      ringColor: "#2C5CC5",
    },
    {
      id: "cons-mus-2",
      name: "Aaditya Rikhari",
      channelId: "UCf4rdDUfjjbx0UbGaeirODQ",
      url: "https://www.youtube.com/channel/UCf4rdDUfjjbx0UbGaeirODQ",
      ringColor: "#2F80ED",
    },
    {
      id: "cons-mus-3",
      name: "Honey Singh",
      channelId: "UC1KonH1j8WMhc5cT6Bp7NtA",
      url: "https://www.youtube.com/channel/UC1KonH1j8WMhc5cT6Bp7NtA",
      ringColor: "#E8A317",
    },
    {
      id: "cons-mus-4",
      name: "Karan Aujla",
      channelId: "UC3XBkDeCVXCoCofFgfUZXGw",
      url: "https://www.youtube.com/channel/UC3XBkDeCVXCoCofFgfUZXGw",
      ringColor: "#2FA866",
    },
    {
      id: "cons-mus-5",
      name: "Emiway Bantai",
      channelId: "UCHmk8iNJHvf5mGN6_pkPc7g",
      url: "https://www.youtube.com/channel/UCHmk8iNJHvf5mGN6_pkPc7g",
      ringColor: "#D64B3C",
    },
  ] satisfies ConsumptionCreatorSource[],

  comedySubtitle: "Because life's better with a good laugh.",
  comedy: [
    {
      id: "cons-com-1",
      name: "Samay Raina",
      handle: "@SamayRainaOfficial",
      url: "https://www.youtube.com/@SamayRainaOfficial",
      ringColor: "#2C5CC5",
    },
    {
      id: "cons-com-2",
      name: "Gaurav Kapoor",
      handle: "@GauravKapoor",
      url: "https://www.youtube.com/@GauravKapoor",
      ringColor: "#E8A317",
    },
    {
      id: "cons-com-3",
      name: "Munawar Faruqui",
      handle: "@munawar0018",
      url: "https://www.youtube.com/@munawar0018",
      ringColor: "#2FA866",
    },
    {
      id: "cons-com-4",
      name: "Abhishek Upmanyu",
      handle: "@aupmanyu",
      url: "https://www.youtube.com/@aupmanyu",
      ringColor: "#D64B3C",
    },
  ] satisfies ConsumptionCreatorSource[],
};
