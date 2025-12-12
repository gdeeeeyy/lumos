<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import { navigationMenuTriggerStyle } from "$lib/components/ui/navigation-menu/navigation-menu-trigger.svelte";
  import logo from "$lib/assets/lumos.svg";

  // Public PDF URL
  const url =
    "https://tjoobzkjlttzotgcdztp.supabase.co/storage/v1/object/public/Magazine/Academics%20Krishna.pdf";
</script>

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

  <!-- PDF viewer: iframe (primary), object fallback, and a direct download link as final fallback -->
  <div class="flex justify-center my-6">
    <div style="width: 100%; max-width: 1000px;">
      <iframe
        src={url}
        title="PDF Viewer"
        width="100%"
        height="800"
        style="border:1px solid #e5e7eb; border-radius:6px;"
      ></iframe>

      <noscript>
        <div style="margin-top: 0.75rem; color:#374151;">
          JavaScript disabled — <a
            href={url}
            target="_blank"
            rel="noopener noreferrer">open PDF in a new tab</a
          >.
        </div>
      </noscript>

      <div style="margin-top:0.5rem; color:#6b7280; font-size:0.9rem;">
        If the PDF does not appear, click to open it directly:
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          style="color:#111827; margin-left:0.25rem;"
        >
          Open PDF
        </a>
      </div>
    </div>
  </div>
</div>
