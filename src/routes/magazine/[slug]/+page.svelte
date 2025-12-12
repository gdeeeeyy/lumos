<script lang="ts">
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";
  import logo from "$lib/assets/lumos.svg";
  import { onMount } from "svelte"; // Need onMount for date/time updates

  export let data;
  const { magazine, error } = data;

  // Modular Navigation Data
  const navItems = [
    { name: "Magazine", href: "/" },
    { name: "Newsletter", href: "/newsletter" },
  ];

  // Function to check if a link is active
  function isActive(href: string): boolean {
    // Assuming the magazine detail view means the general 'Magazine' category is active
    return href === "/";
  }

  // --- Date/Time Logic (Copied from main page) ---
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
  {#if error}
    <div class="text-center text-red-600 text-xl my-20">
      {error}
    </div>
  {:else}
    <header class="relative max-w-5xl mx-auto px-8 sm:px-16 pt-6 pb-2">
      <div
        class="absolute top-6 right-8 sm:right-16 text-xs text-gray-500 text-right"
      >
        <p>{datePart}</p>
        <p>{timePart}</p>
      </div>

      <div class="flex justify-start items-center">
        <a href="/">
          <img src={logo} alt="Lumos" class="w-24 sm:w-32" />
        </a>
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
      <h1 class="text-3xl sm:text-4xl font-extrabold text-center mb-10">
        {magazine.title}
      </h1>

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
            <div class="mt-3 text-gray-700">
              JavaScript disabled —
              <a
                href={magazine.file_url}
                target="_blank"
                rel="noopener noreferrer"
                class="text-yellow-600 hover:text-yellow-700 underline"
              >
                open PDF in a new tab
              </a>.
            </div>
          </noscript>

          <div class="mt-2 text-gray-500 text-sm">
            If the Magazine does not appear, click to open it directly:
            <a
              href={magazine.file_url}
              target="_blank"
              rel="noopener noreferrer"
              class="text-black font-semibold hover:text-yellow-500 transition-colors duration-200 ml-1"
            >
              Read Magazine
            </a>
          </div>
        </div>
      </div>
    </main>
  {/if}
</div>
