<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import { navigationMenuTriggerStyle } from "$lib/components/ui/navigation-menu/navigation-menu-trigger.svelte";
  import logo from "$lib/assets/lumos.svg";
  import { onMount } from "svelte";
  import { supabase } from "$lib/utils/supabaseClient";

  export let data; // comes from +page.server.ts

  let { magazines, error } = data;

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
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    timePart = now.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  updateDateTime();
  onMount(() => {
    const timer = setInterval(updateDateTime, 1000);
    return () => clearInterval(timer);
  });
</script>

<div class="bg-white font-serif min-h-screen">
  <header class="relative max-w-4xl mx-auto px-6 pt-8 pb-4 border-black">
    <div class="absolute top-8 left-6 text-xs text-gray-500">
      <p>{datePart}</p>
      <p>{timePart}</p>
    </div>

    <div class="flex justify-center items-center">
      <img src={logo} alt="Lumos" class="w-64" />
    </div>
  </header>

  <nav class="mt-2 flex items-center justify-center gap-x-5 py-4">
    <NavigationMenu.Root viewport={false}>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Link>
            <a href="/" class={navigationMenuTriggerStyle()}>Magazine</a>
          </NavigationMenu.Link>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Link>
            <a href="/newsletter" class={navigationMenuTriggerStyle()}
              >Newsletter</a
            >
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
                class="w-28 h-36 bg-gray-100 border border-gray-400 flex items-center justify-center"
              >
                {#if magazine.thumbnail_url}
                  <img
                    src={magazine.thumbnail_url}
                    class="w-full h-full object-cover"
                    alt="thumbnail"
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
                  href={`/magazine/${magazine.slug_title}`}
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
