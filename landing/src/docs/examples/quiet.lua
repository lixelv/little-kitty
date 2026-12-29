-- Do Not Disturb is on, or the screen is locked
trigger("Quiet time", function()
  return system.focus or system.screen.locked
end)
