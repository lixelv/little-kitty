-- Worn while the code editor is in front
trigger("Coding", function()
  return system.apps.front == "com.microsoft.VSCode"
end)
