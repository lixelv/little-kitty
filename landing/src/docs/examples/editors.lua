-- Any of these in front will do
local editors = {
  ["com.microsoft.VSCode"] = true,
  ["com.apple.dt.Xcode"] = true,
  ["dev.zed.Zed"] = true,
}

trigger("In a code editor", function()
  return editors[system.apps.front]
end)
