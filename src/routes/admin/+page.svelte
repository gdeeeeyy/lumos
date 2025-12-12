<script lang="ts">
  import logo from "$lib/assets/lumos.svg";
  import { supabase } from "$lib/utils/supabaseClient";
  import { onMount } from "svelte";
  import * as Popover from "$lib/components/ui/popover/index.js";

  let title = "";
  let publish_date_input = "";
  // Added 'id' to the type definition since we need it for deletion
  let magazines: {
    id: string;
    title: string;
    publish_date: string;
    file_url: string;
  }[] = [];
  let error: string | null = null;
  let fileInputRef: HTMLInputElement;
  let fileToUpload: File | null = null;
  let uploading = false;
  let statusMessage = "";
  let isError = false;
  const bucketName = "Magazine";
  const tableName = "magazine";
  // Function to fetch data from the Supabase table
  async function loadMagazines() {
    error = null;
    // We must select the 'id' column now to use it for deletion
    const { data, error: fetchError } = await supabase
      .from(tableName)
      .select("id, title, publish_date, file_url")
      .order("publish_date", { ascending: false });

    if (fetchError) {
      error = fetchError.message;
      magazines = [];
    } else {
      magazines = data || [];
    }
  }

  // Function to handle deletion of a magazine entry and its file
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

    try {
      // 1. Determine the storage file path from the full URL
      // This assumes the file URL format is consistent with your storage path
      const filePath = magazine.file_url.split(`${bucketName}/`)[1];

      if (filePath) {
        // 2. Delete the file from Supabase Storage
        const { error: storageError } = await supabase.storage
          .from(bucketName)
          .remove([filePath]); // The remove method takes an array of paths

        if (storageError) throw storageError;
      }

      // 3. Delete the record from the database
      const { error: dbError } = await supabase
        .from(tableName)
        .delete()
        .eq("id", magazine.id); // Delete the row matching the unique ID

      if (dbError) throw dbError;

      statusMessage = `${magazine.title} deleted successfully!`;
      isError = false;

      // 4. Refresh the list of magazines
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

  function handleFileSelectionChange(event: Event) {
    const target = event.target as HTMLInputElement;
    fileToUpload = target.files?.[0] || null;
    statusMessage = "";
  }

  function triggerFileInput() {
    fileInputRef?.click();
  }

  async function handleSubmit(event: Event) {
    event.preventDefault();
    statusMessage = "";
    isError = false;
    uploading = true;

    if (!fileToUpload || !title.trim() || !publish_date_input) {
      statusMessage = "Please fill in all fields and select a file.";
      isError = true;
      uploading = false;
      return;
    }

    const dateForDatabase = publish_date_input;
    const originalFileName = fileToUpload.name;
    const filePath = `public/${originalFileName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, fileToUpload, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath);

      const fileUrl = publicUrlData.publicUrl;

      const { error: insertError } = await supabase.from(tableName).insert([
        {
          title: title.trim(),
          publish_date: dateForDatabase,
          file_url: fileUrl,
        },
      ]);

      if (insertError) throw insertError;

      statusMessage = "Item and file uploaded successfully! Refreshing list...";
      isError = false;
      title = "";
      publish_date_input = "";
      fileToUpload = null;
      if (fileInputRef) fileInputRef.value = "";

      await loadMagazines();
    } catch (err: any) {
      console.error(err);
      if (err.message.includes("secret API key")) {
        statusMessage =
          "Configuration Error: Forbidden use of secret API key in browser.";
      } else {
        statusMessage = `Operation failed: ${err.message}`;
      }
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
  <!-- ... (rest of your logo/header markup) ... -->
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
            <input
              name="title"
              type="text"
              bind:value={title}
              placeholder="Enter magazine title"
              required
              disabled={uploading}
              class="border rounded"
            />
            <input
              name="publish_date"
              type="date"
              bind:value={publish_date_input}
              required
              disabled={uploading}
              class="border rounded"
            />
            <input
              name="fileToUpload"
              type="file"
              id="file-upload-input"
              bind:this={fileInputRef}
              accept=".pdf, application/pdf"
              on:change={handleFileSelectionChange}
              class="hidden"
            />

            <button
              type="button"
              on:click={triggerFileInput}
              disabled={uploading}
              class="hover:underline text-blue-500"
            >
              Select/Change PDF File
            </button>

            {#if fileToUpload}
              <p class="file-name-display text-xs text-gray-400">
                Selected: {fileToUpload.name}
              </p>
            {:else}
              <p class="file-name-display text-xs text-gray-400">
                No file selected.
              </p>
            {/if}

            <button
              type="submit"
              disabled={uploading ||
                !fileToUpload ||
                !title.trim() ||
                !publish_date_input}
              class="hover:underline text-blue-500"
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

    <!-- Display Area: Now includes a delete button -->
    <div
      class="flex mx-auto items-center justify-between max-w-2xl py-10 sm:py-10 lg:py-0"
    >
      {#if error}
        <p>Error loading magazines: {error}</p>
      {:else if magazines.length > 0}
        <ul class="list-disc">
          {#each magazines as magazine (magazine.id)}
            <li class="flex items-center justify-between mb-2">
              <a
                class="hover:underline"
                href={magazine.file_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {magazine.title} ({magazine.publish_date})
              </a>
              <!-- Delete Button -->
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
        <p>No magazines found in the database</p>
      {/if}
    </div>
  </div>
</div>
