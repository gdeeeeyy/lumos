<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import { navigationMenuTriggerStyle } from "$lib/components/ui/navigation-menu/navigation-menu-trigger.svelte";
  import logo from "$lib/assets/lumos.svg";

  export let data;
  const { magazine, error } = data;
</script>

{#if error}
  <div class="text-center text-red-600 text-xl my-20">
    {error}
  </div>
{:else}
  <div class="white font-serif">
    <!-- Logo -->
    <div class="relative isolate px-6 pt-14 lg:px-8">
      <div class="mx-auto max-w-2xl py-32 sm:py-48 lg:py-0">
        <div class="items-center">
          <a href="/">
            <img src={logo} alt="Lumos" class="mx-auto w-[300px]" />
          </a>
        </div>
      </div>
    </div>

    <!-- Navigation -->
    <div class="mt-2 flex items-center justify-center gap-x-5">
      <NavigationMenu.Root viewport={false}>
        <NavigationMenu.List>
          <NavigationMenu.Item>
            <NavigationMenu.Link>
              <a href="/" class={navigationMenuTriggerStyle()}> Magazine </a>
            </NavigationMenu.Link>
          </NavigationMenu.Item>

          <NavigationMenu.Item>
            <NavigationMenu.Link>
              <a href="/newsletter" class={navigationMenuTriggerStyle()}>
                Newsletter
              </a>
            </NavigationMenu.Link>
          </NavigationMenu.Item>
        </NavigationMenu.List>
      </NavigationMenu.Root>
    </div>

    <div class="border-t-5 border-double border-black w-2/3 my-2 mx-auto"></div>

    <!-- PDF Viewer -->
    <main class="max-w-4xl mx-auto px-6 py-10">
      <h1 class="text-4xl font-semibold text-center mb-8">{magazine.title}</h1>
      <div class="flex justify-center my-6">
        <div style="width: 100%; max-width: 1000px;">
          <iframe
            src={magazine.file_url}
            title="PDF Viewer"
            width="100%"
            height="800"
            style="border:1px solid #e5e7eb; border-radius:6px;"
          ></iframe>

          <noscript>
            <div style="margin-top: 0.75rem; color:#374151;">
              JavaScript disabled —
              <a
                href={magazine.file_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                open PDF in a new tab
              </a>.
            </div>
          </noscript>

          <div style="margin-top:0.5rem; color:#6b7280; font-size:0.9rem;">
            If the Magazine does not appear, click to open it directly:
            <a
              href={magazine.file_url}
              target="_blank"
              rel="noopener noreferrer"
              style="color:#111827; margin-left:0.25rem;"
            >
              Read Magazine
            </a>
          </div>
        </div>
      </div>
    </main>
  </div>
{/if}
