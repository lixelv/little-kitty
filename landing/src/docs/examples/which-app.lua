-- Shows the ids of apps: switch between them and look under the code
trigger("Which app", function()
  print(system.apps.front)
  return false
end)
