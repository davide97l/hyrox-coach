set -e
mkdir -p ./src
rsync -a --delete ../resources/ ./src/resources/
rsync -a --delete ../screens/ ./src/screens/
cp ../landing.html ./src/index.html