-- On while the cat has its headphones on
local headphones = cat.thing("headphones")

trigger("Together with headphones", function()
  return headphones:worn()
end)
