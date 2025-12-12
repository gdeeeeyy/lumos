<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import { navigationMenuTriggerStyle } from "$lib/components/ui/navigation-menu/navigation-menu-trigger.svelte";
  import logo from "$lib/assets/lumos.svg";
  import { supabase } from "$lib/utils/supabaseClient";
  import { onMount } from "svelte";

  interface FileItem {
    name: string;
    publicUrl: string;
  }

  let files: FileItem[] = [];
  let error: string | null = null;

  const bucketName = "Magazine";

  async function getFiles() {
    const { data: fileList, error: listError } = await supabase.storage
      .from(bucketName)
      .list("", {
        limit: 100, // Adjust limit as needed
        offset: 0,
        sortBy: { column: "name", order: "asc" },
      });

    if (listError) {
      console.error("Error listing files:", listError);
      error = listError.message;
      return;
    }

    files = fileList.map((file: { name: string }) => {
      const { data: urlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(file.name);
      return { name: file.name, publicUrl: urlData.publicUrl };
    });
  }

  onMount(() => {
    getFiles();
  });
</script>

<!-- Include this script tag or install `@tailwindplus/elements` via npm: -->
<!-- <script src="https://cdn.jsdelivr.net/npm/@tailwindplus/elements@1" type="module"></script> -->
<div class="white font-serif">
  <div class="relative isolate px-6 pt-14 lg:px-8">
    <div class="mx-auto max-w-2xl py-32 sm:py-48 lg:py-0">
      <div class="items-center">
        <a href="/">
          <img src={logo} alt="Lumos" class="mx-auto w-[300px]" />
        </a>
      </div>
    </div>
  </div>
  <div class="mt-2 flex items-center justify-center gap-x-5">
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
  </div>
  <div class="border-t-5 border-double border-black w-2/3 my-2 mx-auto"></div>
  <div
    class="mx-auto items-center justify-between max-w-2xl py-10 sm:py-10 lg:py-5"
  >
    <h1 class="text-4xl font-semibold text-center">Magazine releases</h1>
    <div
      class="flex mx-auto items-center justify-between max-w-2xl py-10 sm:py-10 lg:py-0"
    >
      {#if error}
        <p>Error: {error}</p>
      {:else if files.length > 0}
        <ul>
          {#each files.slice(1) as file (file.name)}
            <li>
              <a class="hover:underline" href={file.publicUrl}>{file.name}</a>
            </li>
          {/each}
        </ul>
      {:else}
        <p>No files found in this bucket.</p>
      {/if}
    </div>
  </div>
</div>
