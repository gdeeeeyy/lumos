<script lang="ts">
  import logo from "$lib/assets/lumos.svg";
  import { supabase } from "$lib/utils/supabaseClient";
  import { onMount } from "svelte";

  interface FileItem {
    name: string;
    publicUrl: string;
  }

  let files: FileItem[] = [];
  let error: string | null = null;

  let uploadedFile: File | null = null;
  const bucketName = "Magazine";

  let fileInput: HTMLInputElement; // Will hold a reference to the hidden input
  let selectedFile = null;

  function hiddenButton(event: Event) {
    selectedFile = (event.target as HTMLInputElement).files?.[0];
    // You can now process the selectedFile, e.g., upload it
    console.log("Selected file:", selectedFile);
  }

  function triggerFileInput() {
    fileInput.click(); // Programmatically click the hidden input
  }

  async function handleFileChange(event: Event) {
    uploadedFile = (event.target as HTMLInputElement).files?.[0] || null;
    if (!uploadedFile) {
      alert("Please select a file first");
      return;
    }

    const filePath = `${uploadedFile.name}`; // Or specify a folder: `folder/${uploadedFile.name}`

    let { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, uploadedFile, {
        cacheControl: "3600",
        upsert: false, // Set to true to overwrite existing files
      });

    if (error) {
      console.error("Error uploading file:", error.message);
      alert("Error uploading file: " + error.message);
    } else {
      console.log("File uploaded successfully:", data);
      alert("File uploaded successfully!");
      uploadedFile = null; // Clear the selected file
    }
  }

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
      <input
        type="file"
        bind:this={fileInput}
        on:change={handleFileChange}
        style="display: none"
      />
      <button class="hover:underline text-blue-500" on:click={triggerFileInput}
        >Add</button
      >
    </div>
    <div
      class="flex mx-auto items-center justify-between max-w-2xl py-10 sm:py-10 lg:py-0"
    >
      {#if error}
        <p>Error: {error}</p>
      {:else if files.length > 0}
        <ul>
          {#each files.slice(1) as file (file.name)}
            <li>{file.name}</li>
          {/each}
        </ul>
      {:else}
        <p>No files found in this bucket.</p>
      {/if}
    </div>
  </div>
</div>
