export function demoImage(type = "image/png") {
  const image = type === "image/jpeg"
    ? Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9])
    : type === "image/png"
      ? Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=",
          "base64",
        )
      : Buffer.from("This is not an image.");
  return new Blob([image], { type });
}

export function uploadForm(name, type = "image/png") {
  const form = new FormData();
  form.append("file", new File([demoImage(type)], name, { type }));
  return form;
}
