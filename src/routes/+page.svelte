<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import { navigationMenuTriggerStyle } from "$lib/components/ui/navigation-menu/navigation-menu-trigger.svelte";
  import logo from "$lib/assets/lumos.svg";
  import { supabase } from "$lib/utils/supabaseClient";
  import { onMount } from "svelte";

  let error: string | null = null;
  const tableName = "magazine";

  let magazines: {
    id: string;
    title: string;
    publish_date: string;
    file_url: string;
    thumbnail_url?: string | null;
  }[] = [];
  let currentDate = new Date();
  let datePart = "";
  let timePart = "";

  // Function to update the date and time strings
  function updateDateTime() {
    currentDate = new Date();
    // Format the date part using built-in methods (output may vary by browser locale)
    datePart = currentDate.toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    // Format the time part
    timePart = currentDate.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  // Update initially
  updateDateTime();

  // Set up an interval to update the time every second (client-side only)
  onMount(() => {
    const interval = setInterval(updateDateTime, 1000);

    // Clear the interval when the component is destroyed
    return () => clearInterval(interval);
  });
  async function loadMagazines() {
    error = null;
    const { data, error: fetchError } = await supabase
      .from(tableName)
      .select("id, title, publish_date, file_url, thumbnail_url")
      .order("publish_date", { ascending: false });

    if (fetchError) {
      error = fetchError.message;
      magazines = [];
    } else {
      magazines = data || [];
    }
  }

  onMount(() => {
    loadMagazines();

    const subscription = supabase
      .channel("magazine-channel")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: tableName },
        (payload) => {
          loadMagazines();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  });
</script>

<div class="bg-white font-serif min-h-screen">
  <header class="relative max-w-4xl mx-auto px-6 pt-8 pb-4 border-black">
    <div class="absolute top-8 left-6 text-xs text-gray-500">
      <p>{datePart}</p>
      <p>{timePart}</p>
    </div>
    <!-- <div class="absolute top-8 right-6 text-xl">☀️</div> -->
    <div class="flex justify-center items-center">
      <img src={logo} alt="Lumos" class="w-64" />
    </div>
  </header>
  <nav class="mt-2 flex items-center justify-center gap-x-5 py-4">
    <NavigationMenu.Root viewport={false}>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Link>
            {#snippet child()}
              <a href="/" class={navigationMenuTriggerStyle()}>Magazine</a>
            {/snippet}
          </NavigationMenu.Link>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Link>
            {#snippet child()}
              <a href="/" class={navigationMenuTriggerStyle()}>Newsletter</a>
            {/snippet}
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  </nav>
  <div class="border-t-5 border-double border-black w-2/3 my-2 mx-auto"></div>
  <main class="max-w-4xl mx-auto px-6 py-10">
    <h1 class="text-4xl font-semibold text-center mb-8">Magazine Releases</h1>

    <div class="mx-auto max-w-2xl">
      {#if error}
        <p class="text-red-500">Error loading magazines: {error}</p>
      {:else if magazines.length > 0}
        <ul class="space-y-6">
          {#each magazines as magazine (magazine.id)}
            <li class="flex gap-6 pb-6">
              <div
                class="w-28 h-36 bg-gray-100 border border-gray-400 flex items-center justify-center flex-shrink-0"
              >
                {#if magazine.thumbnail_url}
                  <img
                    src={magazine.thumbnail_url}
                    alt={`Thumbnail for ${magazine.title}`}
                    class="w-full h-full object-cover"
                  />
                {:else}
                  <span class="text-gray-500 text-xs text-center p-2"
                    >No image</span
                  >
                {/if}
              </div>
              <div class="flex flex-col justify-center flex-grow">
                <a
                  class="text-xl font-semibold hover:underline text-blue-600"
                  href={magazine.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {magazine.title}
                </a>
                <p class="text-base text-gray-500 mt-1">
                  Published: {magazine.publish_date}
                </p>
              </div>
            </li>
            <div class="border-t border-gray-300 w-full mx-auto my-6"></div>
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
