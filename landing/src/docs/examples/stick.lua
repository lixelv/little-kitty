-- For five seconds after a USB stick is plugged in
local fresh = false

on("drive.in", function()
  fresh = true
  after(5, function()
    fresh = false
  end)
end)

trigger("New USB stick", function()
  return fresh
end)
