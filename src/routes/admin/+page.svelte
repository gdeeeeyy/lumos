<script lang="ts">
  import logo from "$lib/assets/lumos.svg";
  import { supabase } from "$lib/utils/supabaseClient";
  import { onMount } from "svelte";
  import * as Popover from "$lib/components/ui/popover/index.js";
  import { slugify } from "$lib/utils/slugify";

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
      .select("id, title, publish_date, file_url, thumbnail_url")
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
  <div class="border-t-5 border-double border-black w-2/3 my-5 mx-auto"></div>

  <div>
    <div
      class="flex mx-auto items-center justify-between max-w-2xl py-10 sm:py-10 lg:py-0"
    >
      <h1>Add magazine</h1>
      <Popover.Root>
        <Popover.Trigger class="hover:underline text-blue-500"
          >Add</Popover.Trigger
        >
        <Popover.Content class="w-80 p-4">
          <form on:submit|preventDefault={handleSubmit} class="space-y-2">
            <!-- Removed 'border rounded' classes for borders -->
            <input
              name="title"
              type="text"
              bind:value={title}
              placeholder="Enter magazine title"
              required
              disabled={uploading}
              class="w-full p-2"
            />
            <input
              name="publish_date"
              type="date"
              bind:value={publish_date_input}
              required
              disabled={uploading}
              class="w-full p-2"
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
              class="hover:underline text-blue-500 w-full text-left p-2"
            >
              Select/Change PDF File
            </button>
            {#if fileToUpload}
              <p class="file-name-display text-xs text-gray-400">
                Selected PDF: {fileToUpload.name}
              </p>
            {/if}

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
              class="hover:underline text-blue-500 w-full text-left p-2 mt-2"
            >
              Select/Change Thumbnail Image
            </button>
            {#if thumbnailToUpload}
              <p class="file-name-display text-xs text-gray-400">
                Selected Thumbnail: {thumbnailToUpload.name}
              </p>
            {/if}

            <button
              type="submit"
              disabled={uploading ||
                !fileToUpload ||
                !thumbnailToUpload ||
                !title.trim() ||
                !publish_date_input}
              class="hover:underline text-blue-500 mt-4 w-full p-2"
            >
              {uploading ? "Saving..." : "Add Magazine Issue"}
            </button>

            {#if statusMessage}
              <div
                class="p-3 rounded"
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

    <!-- Display Area: Now includes a delete button and uses the thumbnail URL -->
    <div
      class="flex mx-auto items-center justify-between max-w-2xl py-10 sm:py-10 lg:py-0"
    >
      {#if error}
        <p>Error loading magazines: {error}</p>
      {:else if magazines.length > 0}
        <ul class="list-disc">
          {#each magazines as magazine (magazine.id)}
            <li class="flex items-center justify-between mb-2 p-2 border-b">
              <div class="flex items-center gap-4">
                {#if magazine.thumbnail_url}
                  <img
                    src={magazine.thumbnail_url}
                    alt={`Thumbnail for ${magazine.title}`}
                    class="w-16 h-auto object-cover"
                  />
                {:else}
                  <div
                    class="w-16 h-16 bg-gray-200 flex items-center justify-center"
                  >
                    No image
                  </div>
                {/if}

                <a
                  class="hover:underline text-blue-600"
                  href={magazine.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {magazine.title} ({magazine.publish_date})
                </a>
              </div>
              <button
                on:click={() => deleteMagazine(magazine)}
                disabled={uploading}
                class="text-red-500 hover:text-red-700 ml-4 text-sm"
              >
                Delete
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p>No magazines found in the database table.</p>
      {/if}
    </div>
  </div>
</div>
