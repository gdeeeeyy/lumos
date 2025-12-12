<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import logo from "$lib/assets/lumos.svg";
  import { onMount } from "svelte";
  import { supabase } from "$lib/utils/supabaseClient";
  import { page } from "$app/stores";

  export let data; // comes from +page.server.ts

  let { magazines, error } = data;

  // Modular Navigation Data
  const navItems = [
    { name: "Magazine", href: "/" },
    { name: "Newsletter", href: "/newsletter" },
  ];

  // Function to check if a link is active
  function isActive(href: string): boolean {
    return $page.url.pathname === href;
  }

  // --- REAL-TIME UPDATES ---
  onMount(() => {
    const channel = supabase
      .channel("magazine-channel")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "magazine" },
        async () => {
          const { data } = await supabase
            .from("magazine")
            .select(
              "id, title, publish_date, file_url, thumbnail_url, slug_title"
            )
            .order("publish_date", { ascending: false });

          magazines = data ?? [];
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  });

  // date/time logic
  let datePart = "";
  let timePart = "";

  function updateDateTime() {
    const now = new Date();
    datePart = now.toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    timePart = now.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  updateDateTime();
  onMount(() => {
    const timer = setInterval(updateDateTime, 1000);
    return () => clearInterval(timer);
  });
</script>

<div class="bg-gray-50 font-sans text-gray-800 min-h-screen">
  <header class="relative max-w-5xl mx-auto px-8 sm:px-16 pt-6 pb-2">
    <div
      class="absolute top-6 right-8 sm:right-16 text-xs text-gray-500 text-right"
    >
      <p>{datePart}</p>
      <p>{timePart}</p>
    </div>

    <div class="flex justify-start items-center">
      <a href="/"><img src={logo} alt="Lumos" class="w-24 sm:w-32" /></a>
    </div>
  </header>

  <div class="max-w-5xl mx-auto border-t border-gray-100 px-8 sm:px-16"></div>

  <nav class="mt-0 py-2">
    <div class="max-w-5xl mx-auto border-y border-gray-100">
      <NavigationMenu.Root viewport={false}>
        <NavigationMenu.List class="flex justify-start px-8 sm:px-16">
          {#each navItems as item (item.name)}
            <NavigationMenu.Item>
              <NavigationMenu.Link class="transition-colors duration-200">
                <a
                  href={item.href}
                  class="font-medium text-base px-3 py-1 mr-2"
                  class:text-black={isActive(item.href)}
                  class:border-b-2={isActive(item.href)}
                  class:border-yellow-500={isActive(item.href)}
                  class:text-gray-500={!isActive(item.href)}
                  class:hover:text-yellow-500={!isActive(item.href)}
                >
                  {item.name}
                </a>
              </NavigationMenu.Link>
            </NavigationMenu.Item>
          {/each}
        </NavigationMenu.List>
      </NavigationMenu.Root>
    </div>
  </nav>

  <main class="max-w-5xl mx-auto px-8 sm:px-16 pt-10 pb-20">
    <h1 class="text-3xl sm:text-4xl font-extrabold text-center mb-12">
      LATEST MAGAZINE RELEASE
    </h1>

    <div class="mx-auto max-w-4xl">
      {#if error}
        <p class="text-red-500 text-center">{error}</p>
      {:else if magazines.length > 0}
        {#if magazines[0]}
          <div class="mb-16">
            <div class="flex flex-col sm:flex-row gap-10">
              <div
                class="relative w-full h-auto sm:w-1/3 sm:h-auto bg-gray-100 border border-gray-300 flex items-center justify-center overflow-visible mx-auto sm:mx-0"
              >
                <div class="star-burst star-burst-lg">
                  <div class="star-text star-text-lg">!!!</div>
                </div>

                {#if magazines[0].thumbnail_url}
                  <img
                    src={magazines[0].thumbnail_url}
                    class="w-full h-full object-cover aspect-w-4 aspect-h-5"
                    alt="thumbnail"
                  />
                {:else}
                  <span class="text-gray-500 text-sm text-center p-4"
                    >No image</span
                  >
                {/if}
              </div>

              <div class="flex flex-col justify-center flex-grow sm:w-2/3">
                <p
                  class="text-xs font-semibold text-yellow-500 mb-2 uppercase tracking-wider"
                >
                  New Issue
                </p>
                <a
                  class="text-4xl sm:text-5xl font-extrabold hover:text-yellow-500 transition-colors duration-200 break-words mb-4"
                  href={`/magazine/${magazines[0].slug_title}`}
                >
                  {magazines[0].title}
                </a>
                <p class="text-lg text-gray-500 mb-6">
                  Published: {magazines[0].publish_date}
                </p>
                <a
                  href={`/magazine/${magazines[0].slug_title}`}
                  class="inline-block px-6 py-2 bg-yellow-500 text-black text-base font-semibold uppercase tracking-wider rounded-md hover:bg-yellow-600 transition-colors duration-200 w-fit"
                >
                  Read Now →
                </a>
              </div>
            </div>
          </div>
        {/if}

        <h2
          class="text-2xl font-bold text-gray-700 mb-6 border-t pt-8 border-gray-200"
        >
          Previous Issues
        </h2>

        <ul class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {#each magazines.slice(1) as magazine (magazine.id)}
            <li class="group flex flex-col p-2">
              <div
                class="w-full h-auto bg-gray-100 border border-gray-300 flex items-center justify-center mb-3"
              >
                {#if magazine.thumbnail_url}
                  <img
                    src={magazine.thumbnail_url}
                    class="w-full h-full object-cover aspect-w-4 aspect-h-5"
                    alt="thumbnail"
                  />
                {:else}
                  <span class="text-gray-500 text-xs text-center p-4"
                    >No image</span
                  >
                {/if}
              </div>
              <div class="flex flex-col flex-grow">
                <a
                  class="text-lg font-semibold hover:text-yellow-500 transition-colors duration-200 break-words mb-1"
                  href={`/magazine/${magazine.slug_title}`}
                >
                  {magazine.title}
                </a>
                <p class="text-sm text-gray-500">
                  {magazine.publish_date}
                </p>
              </div>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="text-center text-gray-500">
          No magazines found in the database.
        </p>
      {/if}
    </div>
  </main>
</div>

<style>
  /* Keyframes for the smooth rotation effect */
  @keyframes rotation {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  /* Base styling for the star-burst (Yellow Color) */
  .star-burst {
    position: absolute;
    z-index: 10;
    background-color: #f59e0b;
    display: flex;
    align-items: center;
    justify-content: center;
    clip-path: polygon(
      50% 0%,
      61% 35%,
      98% 35%,
      68% 57%,
      79% 91%,
      50% 70%,
      21% 91%,
      32% 57%,
      2% 35%,
      39% 35%
    );
    animation: rotation 4s linear infinite;
  }

  /* STYLING FOR THE LARGE FEATURED ITEM */
  .star-burst-lg {
    top: -10px;
    left: -10px;
    width: 75px;
    height: 75px;
  }

  .star-text {
    color: black;
    font-weight: bold;
    animation: rotation 4s linear infinite reverse;
  }

  .star-text-lg {
    font-size: 1.5rem;
  }
</style>
