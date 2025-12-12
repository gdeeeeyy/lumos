<script lang="ts">
  import logo from "$lib/assets/lumos.svg";
  import { supabase } from "$lib/utils/supabaseClient";
  import { onMount } from "svelte";
  import * as Popover from "$lib/components/ui/popover/index.js";
  import { slugify } from "$lib/utils/slugify";
  // Import needed for consistency, though we won't show it here.
  import * as NavigationMenu from "$lib/components/ui/navigation-menu/index.js";

  let title = "";
  let publish_date_input = "";
  let magazines: {
    id: string;
    title: string;
    publish_date: string;
    file_url: string;
    thumbnail_url: string | null;
    slug_title: string | null;
  }[] = [];
  let error: string | null = null;
  let fileInputRef: HTMLInputElement;
  let thumbnailInputRef: HTMLInputElement;
  let fileToUpload: File | null = null;
  let thumbnailToUpload: File | null = null;
  let uploading = false;
  let statusMessage = "";
  let isError = false;
  const bucketName = "Magazine";
  const tableName = "magazine";

  async function loadMagazines() {
    error = null;
    const { data, error: fetchError } = await supabase
      .from(tableName)
      .select("id, title, publish_date, file_url, thumbnail_url, slug_title")
      .order("publish_date", { ascending: false });

    if (fetchError) {
      error = fetchError.message;
      magazines = [];
    } else {
      magazines = data || [];
    }
  }

  async function deleteMagazine(magazine: (typeof magazines)[0]) {
    if (
      !confirm(
        `Are you sure you want to delete "${magazine.title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    uploading = true;
    statusMessage = `Deleting ${magazine.title}...`;
    isError = false;

    const filesToDelete = [];

    // Determine the storage file paths with subfolders included
    const filePath = magazine.file_url.split(`${bucketName}/`)[1];
    if (filePath) filesToDelete.push(filePath);

    if (magazine.thumbnail_url) {
      const thumbnailPath = magazine.thumbnail_url.split(`${bucketName}/`)[1];
      if (thumbnailPath) filesToDelete.push(thumbnailPath);
    }

    try {
      if (filesToDelete.length > 0) {
        const { error: storageError } = await supabase.storage
          .from(bucketName)
          .remove(filesToDelete);

        if (storageError) throw storageError;
      }

      const { error: dbError } = await supabase
        .from(tableName)
        .delete()
        .eq("id", magazine.id);

      if (dbError) throw dbError;

      statusMessage = `${magazine.title} deleted successfully!`;
      isError = false;

      await loadMagazines();
    } catch (err: any) {
      console.error(err);
      statusMessage = `Deletion failed: ${err.message}`;
      isError = true;
    } finally {
      uploading = false;
    }
  }

  onMount(() => {
    loadMagazines();
  });

  function handleFileSelectionChange(event: Event, type: "main" | "thumbnail") {
    const target = event.target as HTMLInputElement;
    if (type === "main") {
      fileToUpload = target.files?.[0] || null;
    } else {
      thumbnailToUpload = target.files?.[0] || null;
    }
    statusMessage = "";
  }

  function triggerFileInput(type: "main" | "thumbnail") {
    if (type === "main") {
      fileInputRef?.click();
    } else {
      thumbnailInputRef?.click();
    }
  }

  async function handleSubmit(event: Event) {
    event.preventDefault();
    statusMessage = "";
    isError = false;
    uploading = true;

    if (
      !fileToUpload ||
      !title.trim() ||
      !publish_date_input ||
      !thumbnailToUpload
    ) {
      statusMessage =
        "Please fill in all fields, select a PDF file, and select a thumbnail image.";
      isError = true;
      uploading = false;
      return;
    }

    const dateForDatabase = publish_date_input;
    const originalFileName = fileToUpload.name;
    const originalThumbnailName = thumbnailToUpload.name;
    // Updated file paths to use new subfolders
    const filePath = `public/pdfs/${originalFileName}`;
    const thumbnailPath = `public/thumbnails/${originalThumbnailName}`;

    try {
      // --- Step 1: Upload both files to Supabase Storage ---
      const { error: uploadPdfError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, fileToUpload, { upsert: true });
      if (uploadPdfError) throw uploadPdfError;

      const { error: uploadThumbnailError } = await supabase.storage
        .from(bucketName)
        .upload(thumbnailPath, thumbnailToUpload, { upsert: true });
      if (uploadThumbnailError) throw uploadThumbnailError;

      // --- Step 2: Get the public URLs for both uploaded files ---
      const { data: publicPdfUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath);
      const fileUrl = publicPdfUrlData.publicUrl;

      const { data: publicThumbnailUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(thumbnailPath);
      const thumbnailUrl = publicThumbnailUrlData.publicUrl;

      // --- Step 3: Insert the data AND both file URLs into the database ---
      const { error: insertError } = await supabase.from(tableName).insert([
        {
          title: title.trim(),
          publish_date: dateForDatabase,
          file_url: fileUrl,
          thumbnail_url: thumbnailUrl,
          slug_title: slugify(title.trim()),
        },
      ]);

      if (insertError) throw insertError;

      statusMessage =
        "Item and files uploaded successfully! Refreshing list...";
      isError = false;
      // Reset form fields
      title = "";
      publish_date_input = "";
      fileToUpload = null;
      thumbnailToUpload = null;
      if (fileInputRef) fileInputRef.value = "";
      if (thumbnailInputRef) thumbnailInputRef.value = "";

      await loadMagazines();
    } catch (err: any) {
      console.error(err);
      statusMessage = `Operation failed: ${err.message}`;
      isError = true;
    } finally {
      uploading = false;
    }
  }

  $: if (statusMessage) {
    console.log(`Status Update: ${statusMessage}`);
  }
</script>

<div class="bg-gray-50 font-sans text-gray-800 min-h-screen">
  <header class="relative max-w-5xl mx-auto px-8 sm:px-16 pt-6 pb-2">
    <div class="flex justify-start items-center">
      <a href="/">
        <img src={logo} alt="Lumos" class="w-24 sm:w-32" />
      </a>
    </div>
  </header>

  <div class="max-w-5xl mx-auto border-t border-gray-100 px-8 sm:px-16"></div>

  <div class="max-w-3xl mx-auto px-8 sm:px-16 pt-10 pb-20">
    <h1 class="text-3xl font-extrabold text-gray-900 mb-8 border-b pb-2">
      Magazine Administration
    </h1>

    <div
      class="flex items-center justify-between mb-8 pb-4 border-b border-gray-200"
    >
      <h2 class="text-xl font-semibold">Current Issues List</h2>
      <Popover.Root>
        <Popover.Trigger
          class="px-4 py-2 bg-yellow-500 text-black font-semibold rounded-md hover:bg-yellow-600 transition-colors duration-200 text-sm"
          >+ Add New Magazine</Popover.Trigger
        >
        <Popover.Content class="w-80 p-4 border rounded-md shadow-lg bg-white">
          <form on:submit|preventDefault={handleSubmit} class="space-y-3">
            <h3 class="text-lg font-bold mb-2">Upload New Issue</h3>

            <input
              name="title"
              type="text"
              bind:value={title}
              placeholder="Magazine Title"
              required
              disabled={uploading}
              class="w-full p-2 border border-gray-300 rounded-md focus:ring-yellow-500 focus:border-yellow-500"
            />
            <input
              name="publish_date"
              type="date"
              bind:value={publish_date_input}
              required
              disabled={uploading}
              class="w-full p-2 border border-gray-300 rounded-md focus:ring-yellow-500 focus:border-yellow-500"
            />

            <input
              type="file"
              id="file-upload-input"
              bind:this={fileInputRef}
              accept=".pdf, application/pdf"
              on:change={(e) => handleFileSelectionChange(e, "main")}
              class="hidden"
            />
            <button
              type="button"
              on:click={() => triggerFileInput("main")}
              disabled={uploading}
              class="text-sm w-full text-left p-2 border border-dashed border-gray-400 text-gray-600 hover:text-black hover:border-black transition-colors rounded-md"
            >
              {#if fileToUpload}
                Change PDF: <span class="font-semibold text-black"
                  >{fileToUpload.name}</span
                >
              {:else}
                Select PDF File *
              {/if}
            </button>

            <input
              type="file"
              id="thumbnail-upload-input"
              bind:this={thumbnailInputRef}
              accept="image/png, image/jpeg"
              on:change={(e) => handleFileSelectionChange(e, "thumbnail")}
              class="hidden"
            />
            <button
              type="button"
              on:click={() => triggerFileInput("thumbnail")}
              disabled={uploading}
              class="text-sm w-full text-left p-2 border border-dashed border-gray-400 text-gray-600 hover:text-black hover:border-black transition-colors rounded-md"
            >
              {#if thumbnailToUpload}
                Change Thumbnail: <span class="font-semibold text-black"
                  >{thumbnailToUpload.name}</span
                >
              {:else}
                Select Thumbnail Image *
              {/if}
            </button>

            <button
              type="submit"
              disabled={uploading ||
                !fileToUpload ||
                !thumbnailToUpload ||
                !title.trim() ||
                !publish_date_input}
              class="mt-4 w-full p-2 font-bold uppercase rounded-md transition-colors duration-200"
              class:bg-yellow-500={!uploading}
              class:hover:bg-yellow-600={!uploading}
              class:bg-gray-300={uploading}
              class:text-black={!uploading}
              class:text-gray-600={uploading}
            >
              {uploading ? "Saving..." : "Add Magazine Issue"}
            </button>

            {#if statusMessage}
              <div
                class="p-3 rounded-md text-xs font-medium"
                class:bg-red-100={isError}
                class:text-red-700={isError}
                class:bg-green-100={!isError}
                class:text-green-700={!isError}
              >
                {statusMessage}
              </div>
            {/if}
          </form>
        </Popover.Content>
      </Popover.Root>
    </div>

    <div>
      {#if error}
        <p class="text-red-500">Error loading magazines: {error}</p>
      {:else if magazines.length > 0}
        <ul class="space-y-4">
          {#each magazines as magazine (magazine.id)}
            <li
              class="flex items-center justify-between p-3 border rounded-md bg-white shadow-sm"
            >
              <div class="flex items-center gap-4 flex-grow">
                {#if magazine.thumbnail_url}
                  <img
                    src={magazine.thumbnail_url}
                    alt={`Thumbnail for ${magazine.title}`}
                    class="w-12 h-16 object-cover border border-gray-200"
                  />
                {:else}
                  <div
                    class="w-12 h-16 bg-gray-200 flex items-center justify-center text-xs text-gray-500"
                  >
                    No image
                  </div>
                {/if}

                <div class="flex flex-col">
                  <a
                    class="text-base font-semibold text-gray-800 hover:text-yellow-500 transition-colors"
                    href={magazine.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {magazine.title}
                  </a>
                  <p class="text-sm text-gray-500">
                    Published: {magazine.publish_date}
                    ({magazine.slug_title ? magazine.slug_title : "No Slug"})
                  </p>
                </div>
              </div>
              <button
                on:click={() => deleteMagazine(magazine)}
                disabled={uploading}
                class="text-red-500 hover:text-red-700 ml-4 p-2 text-sm font-medium transition-colors border border-red-500 rounded-md"
              >
                Delete
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="text-gray-500">No magazines found in the database table.</p>
      {/if}
    </div>
  </div>
</div>
