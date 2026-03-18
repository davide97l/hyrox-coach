set -e
mkdir -p ./src
rsync -a --delete --quiet ../resources/ ./src/resources/
rsync -a --delete --quiet ../screens/ ./src/screens/
cp ../landing.html ./src/index.html