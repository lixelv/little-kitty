trigger("USB stick plugged in", function()
  return system.drive.present
end)
